// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// ============================================================
//  OpenZeppelin Imports
// ============================================================
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title  CampusElection
 * @author Election Administration Smart Contract
 * @notice A secure, transparent, and auditable blockchain-based campus
 *         electoral system that supports exactly 3 predefined candidates.
 *
 * @dev    Architecture overview
 *         ──────────────────────
 *         • Inherits Ownable    – only the deployer (admin) controls
 *                                 lifecycle functions.
 *         • Inherits ReentrancyGuard – guards the vote() function.
 *         • Inherits Pausable   – emergency-stop capability.
 *
 *         Election flow
 *         ─────────────
 *         NOT_STARTED  →  (owner calls startElection)
 *         ACTIVE       →  (owner calls endElection)
 *         ENDED
 *
 *         Commit-reveal privacy (bonus)
 *         ─────────────────────────────
 *         Voters may optionally commit a hashed vote during ACTIVE phase
 *         and reveal it after the election ends, preventing front-running.
 *         Conventional (direct) voting is also supported simultaneously;
 *         callers choose their preferred path.
 *
 *         IPFS manifesto hashes are stored per-candidate for off-chain
 *         document / image retrieval.
 */
contract CampusElection is Ownable, ReentrancyGuard, Pausable {

    // ================================================================
    //  Constants
    // ================================================================

    /// @notice The exact number of candidates supported by this contract.
    uint8 public constant CANDIDATE_COUNT = 3;

    // ================================================================
    //  Enumerations
    // ================================================================

    /**
     * @notice Represents the lifecycle state of the election.
     * @dev    Transitions are strictly linear; there is no going back.
     */
    enum ElectionState { NOT_STARTED, ACTIVE, ENDED }

    // ================================================================
    //  Structs
    // ================================================================

    /**
     * @notice Immutable profile of a single candidate.
     * @param  name         Full candidate name.
     * @param  department   Department or party affiliation (optional).
     * @param  manifestoIpfs IPFS CID pointing to the candidate's manifesto
     *                      document / image stored off-chain.
     * @param  voteCount    Running tally of votes received.
     */
    struct Candidate {
        string  name;
        string  department;
        string  manifestoIpfs;
        uint256 voteCount;
    }

    /**
     * @notice Per-voter record used for authentication and double-vote
     *         prevention.
     * @param  isWhitelisted Whether the address is eligible to vote.
     * @param  hasVoted      True once a conventional vote has been cast.
     * @param  hasCommitted  True once a commit-reveal commitment exists.
     * @param  hasRevealed   True once a commit-reveal vote has been revealed.
     * @param  commitHash    keccak256(abi.encodePacked(candidateId, secret))
     *                       stored during the commit phase.
     */
    struct Voter {
        bool    isWhitelisted;
        bool    hasVoted;
        bool    hasCommitted;
        bool    hasRevealed;
        bytes32 commitHash;
    }

    // ================================================================
    //  State Variables
    // ================================================================

    /// @notice Fixed-size array holding all three candidates.
    Candidate[CANDIDATE_COUNT] private _candidates;

    /// @notice Maps voter wallet address → voter record.
    mapping(address => Voter) private _voters;

    /// @notice Current lifecycle state of the election.
    ElectionState public electionState;

    /// @notice Block timestamp when the election was started.
    uint256 public electionStartTime;

    /// @notice Block timestamp when the election was ended.
    uint256 public electionEndTime;

    /// @notice Cumulative number of votes cast (conventional + revealed).
    uint256 public totalVotesCast;

    // ================================================================
    //  Events
    // ================================================================

    /**
     * @notice Emitted when an address is added to the voter whitelist.
     * @param  voter The newly registered voter address.
     */
    event VoterRegistered(address indexed voter);

    /**
     * @notice Emitted when an address is removed from the voter whitelist.
     * @param  voter The de-registered voter address.
     */
    event VoterDeregistered(address indexed voter);

    /**
     * @notice Emitted when a conventional vote is cast.
     * @param  voter       The voting address.
     * @param  candidateId Zero-based index of the chosen candidate (0–2).
     * @param  timestamp   Block timestamp of the vote.
     */
    event VoteCast(address indexed voter, uint8 indexed candidateId, uint256 timestamp);

    /**
     * @notice Emitted when a voter commits a hashed vote (commit-reveal).
     * @param  voter      The committing address.
     * @param  commitHash The stored commitment hash.
     */
    event VoteCommitted(address indexed voter, bytes32 commitHash);

    /**
     * @notice Emitted when a committed vote is revealed post-election.
     * @param  voter       The revealing address.
     * @param  candidateId The candidate voted for.
     */
    event VoteRevealed(address indexed voter, uint8 indexed candidateId);

    /**
     * @notice Emitted when the election transitions to ACTIVE.
     * @param  timestamp Block timestamp of the start.
     */
    event ElectionStarted(uint256 timestamp);

    /**
     * @notice Emitted when the election transitions to ENDED.
     * @param  timestamp  Block timestamp of the end.
     * @param  totalVotes Total valid votes tallied.
     */
    event ElectionEnded(uint256 timestamp, uint256 totalVotes);

    /**
     * @notice Emitted when the contract is paused in an emergency.
     * @param  admin The owner who triggered the pause.
     */
    event EmergencyPaused(address indexed admin);

    /**
     * @notice Emitted when the emergency pause is lifted.
     * @param  admin The owner who lifted the pause.
     */
    event EmergencyUnpaused(address indexed admin);

    // ================================================================
    //  Modifiers
    // ================================================================

    /**
     * @dev Reverts if the election is not currently ACTIVE.
     */
    modifier onlyDuringActive() {
        require(electionState == ElectionState.ACTIVE, "Election: not active");
        _;
    }

    /**
     * @dev Reverts if the election has not yet ENDED.
     */
    modifier onlyAfterEnded() {
        require(electionState == ElectionState.ENDED, "Election: not ended yet");
        _;
    }

    /**
     * @dev Reverts if `candidateId` is out of the valid range [0, 2].
     */
    modifier validCandidate(uint8 candidateId) {
        require(candidateId < CANDIDATE_COUNT, "Election: invalid candidate ID");
        _;
    }

    // ================================================================
    //  Constructor
    // ================================================================

    /**
     * @notice Deploys the contract and predefines all three candidates.
     * @dev    Candidate data is immutable after deployment; on-chain
     *         storage uses a fixed-size array to avoid unbounded loops.
     *
     * @param  names         Candidate full names        [3 elements]
     * @param  departments   Department / party labels   [3 elements]
     * @param  manifestoCids IPFS CIDs for manifestos   [3 elements]
     */
    constructor(
        string[CANDIDATE_COUNT] memory names,
        string[CANDIDATE_COUNT] memory departments,
        string[CANDIDATE_COUNT] memory manifestoCids
    ) Ownable(msg.sender) {
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            require(bytes(names[i]).length > 0, "Election: empty candidate name");
            _candidates[i] = Candidate({
                name:         names[i],
                department:   departments[i],
                manifestoIpfs: manifestoCids[i],
                voteCount:    0
            });
        }
        electionState = ElectionState.NOT_STARTED;
    }

    // ================================================================
    //  Admin: Voter Management
    // ================================================================

    /**
     * @notice Adds a single wallet address to the eligible-voter whitelist.
     * @dev    Only callable by the contract owner.
     *         Emits {VoterRegistered}.
     * @param  voter The student wallet address to register.
     */
    function registerVoter(address voter) external onlyOwner {
        require(voter != address(0),          "Election: zero address");
        require(!_voters[voter].isWhitelisted, "Election: already registered");
        _voters[voter].isWhitelisted = true;
        emit VoterRegistered(voter);
    }

    /**
     * @notice Batch-registers multiple voter addresses in one transaction.
     * @dev    Gas-conscious: avoids a public loop in a critical path by
     *         keeping this an admin-only utility.
     *         Emits {VoterRegistered} for each new address.
     * @param  voters Array of student wallet addresses to register.
     */
    function registerVotersBatch(address[] calldata voters) external onlyOwner {
        uint256 len = voters.length;
        require(len > 0, "Election: empty array");
        for (uint256 i = 0; i < len; i++) {
            address v = voters[i];
            require(v != address(0), "Election: zero address in batch");
            if (!_voters[v].isWhitelisted) {
                _voters[v].isWhitelisted = true;
                emit VoterRegistered(v);
            }
        }
    }

    /**
     * @notice Removes a wallet address from the whitelist.
     * @dev    Cannot de-register someone who has already voted.
     *         Emits {VoterDeregistered}.
     * @param  voter The student wallet address to remove.
     */
    function deregisterVoter(address voter) external onlyOwner {
        require(_voters[voter].isWhitelisted, "Election: not registered");
        require(!_voters[voter].hasVoted,     "Election: already voted");
        _voters[voter].isWhitelisted = false;
        emit VoterDeregistered(voter);
    }

    // ================================================================
    //  Admin: Election Lifecycle
    // ================================================================

    /**
     * @notice Transitions the election from NOT_STARTED → ACTIVE.
     * @dev    Emits {ElectionStarted}.
     */
    function startElection() external onlyOwner {
        require(electionState == ElectionState.NOT_STARTED, "Election: already started");
        electionState     = ElectionState.ACTIVE;
        electionStartTime = block.timestamp;
        emit ElectionStarted(block.timestamp);
    }

    /**
     * @notice Transitions the election from ACTIVE → ENDED.
     * @dev    After this call, reveal phase for commit-reveal voters opens.
     *         Emits {ElectionEnded}.
     */
    function endElection() external onlyOwner {
        require(electionState == ElectionState.ACTIVE, "Election: not active");
        electionState   = ElectionState.ENDED;
        electionEndTime = block.timestamp;
        emit ElectionEnded(block.timestamp, totalVotesCast);
    }

    // ================================================================
    //  Admin: Emergency Controls (Pausable)
    // ================================================================

    /**
     * @notice Pauses all state-changing voter functions in an emergency.
     * @dev    Uses OpenZeppelin Pausable. Emits {EmergencyPaused}.
     */
    function emergencyPause() external onlyOwner {
        _pause();
        emit EmergencyPaused(msg.sender);
    }

    /**
     * @notice Resumes operations after an emergency pause.
     * @dev    Emits {EmergencyUnpaused}.
     */
    function emergencyUnpause() external onlyOwner {
        _unpause();
        emit EmergencyUnpaused(msg.sender);
    }

    // ================================================================
    //  Core: Conventional Voting
    // ================================================================

    /**
     * @notice Casts a direct vote for the specified candidate.
     * @dev    Security checklist enforced:
     *         1. Contract must not be paused.
     *         2. Election must be ACTIVE.
     *         3. Caller must be whitelisted.
     *         4. Caller must not have voted before (direct or revealed).
     *         5. Candidate ID must be in [0, 2].
     *         ReentrancyGuard prevents re-entrant exploitation.
     *         Emits {VoteCast}.
     *
     * @param  candidateId Zero-based index of the candidate to vote for.
     */
    function vote(uint8 candidateId)
        external
        nonReentrant
        whenNotPaused
        onlyDuringActive
        validCandidate(candidateId)
    {
        Voter storage voter = _voters[msg.sender];
        require(voter.isWhitelisted, "Election: not whitelisted");
        require(!voter.hasVoted,     "Election: already voted");
        require(!voter.hasRevealed,  "Election: commit-reveal already used");

        voter.hasVoted = true;
        _candidates[candidateId].voteCount++;
        totalVotesCast++;

        emit VoteCast(msg.sender, candidateId, block.timestamp);
    }

    // ================================================================
    //  Bonus: Commit-Reveal Voting (Privacy)
    // ================================================================

    /**
     * @notice Phase 1 — commits a hashed vote during the ACTIVE phase.
     * @dev    The commitment is:
     *           keccak256(abi.encodePacked(candidateId, secret))
     *         where `secret` is a private salt chosen by the voter.
     *         This prevents observers from knowing who you voted for until
     *         the reveal phase.
     *         Emits {VoteCommitted}.
     *
     * @param  commitment The keccak256 hash of (candidateId ++ secret).
     */
    function commitVote(bytes32 commitment)
        external
        whenNotPaused
        onlyDuringActive
    {
        Voter storage voter = _voters[msg.sender];
        require(voter.isWhitelisted,  "Election: not whitelisted");
        require(!voter.hasVoted,      "Election: already voted directly");
        require(!voter.hasCommitted,  "Election: already committed");

        voter.hasCommitted = true;
        voter.commitHash   = commitment;

        emit VoteCommitted(msg.sender, commitment);
    }

    /**
     * @notice Phase 2 — reveals a previously committed vote after election ends.
     * @dev    The contract re-derives the hash from the supplied `candidateId`
     *         and `secret` and compares it with the stored commitment.
     *         On success, the vote is tallied exactly once.
     *         Emits {VoteRevealed}.
     *
     * @param  candidateId The candidate (0–2) encoded in the original commit.
     * @param  secret      The private salt used during commitVote().
     */
    function revealVote(uint8 candidateId, bytes32 secret)
        external
        nonReentrant
        whenNotPaused
        onlyAfterEnded
        validCandidate(candidateId)
    {
        Voter storage voter = _voters[msg.sender];
        require(voter.isWhitelisted, "Election: not whitelisted");
        require(voter.hasCommitted,  "Election: no commitment found");
        require(!voter.hasRevealed,  "Election: already revealed");
        require(!voter.hasVoted,     "Election: already voted directly");

        bytes32 expected = keccak256(abi.encodePacked(candidateId, secret));
        require(voter.commitHash == expected, "Election: invalid reveal");

        voter.hasRevealed = true;
        _candidates[candidateId].voteCount++;
        totalVotesCast++;

        emit VoteRevealed(msg.sender, candidateId);
    }

    // ================================================================
    //  Public View: Candidate & Voter Queries
    // ================================================================

    /**
     * @notice Returns the full profile of a single candidate.
     * @param  candidateId Zero-based candidate index (0–2).
     * @return name         Candidate's full name.
     * @return department   Department or party affiliation.
     * @return manifestoIpfs IPFS CID of the manifesto.
     * @return voteCount    Current vote tally.
     */
    function getCandidate(uint8 candidateId)
        external
        view
        validCandidate(candidateId)
        returns (
            string memory name,
            string memory department,
            string memory manifestoIpfs,
            uint256       voteCount
        )
    {
        Candidate storage c = _candidates[candidateId];
        return (c.name, c.department, c.manifestoIpfs, c.voteCount);
    }

    /**
     * @notice Returns the profiles of all three candidates in one call.
     * @dev    Structured return avoids repeated external calls from the UI.
     * @return names         Array of candidate names.
     * @return departments   Array of department labels.
     * @return manifestoCids Array of IPFS CIDs.
     * @return voteCounts    Array of current vote tallies.
     */
    function getAllCandidates()
        external
        view
        returns (
            string[CANDIDATE_COUNT]  memory names,
            string[CANDIDATE_COUNT]  memory departments,
            string[CANDIDATE_COUNT]  memory manifestoCids,
            uint256[CANDIDATE_COUNT] memory voteCounts
        )
    {
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            names[i]         = _candidates[i].name;
            departments[i]   = _candidates[i].department;
            manifestoCids[i] = _candidates[i].manifestoIpfs;
            voteCounts[i]    = _candidates[i].voteCount;
        }
    }

    /**
     * @notice Returns the voter record for a given address.
     * @param  voter The wallet address to look up.
     * @return isWhitelisted Whether the address is eligible.
     * @return hasVoted      Whether a direct vote has been cast.
     * @return hasCommitted  Whether a commitment exists.
     * @return hasRevealed   Whether a commitment has been revealed.
     */
    function getVoterStatus(address voter)
        external
        view
        returns (
            bool isWhitelisted,
            bool hasVoted,
            bool hasCommitted,
            bool hasRevealed
        )
    {
        Voter storage v = _voters[voter];
        return (v.isWhitelisted, v.hasVoted, v.hasCommitted, v.hasRevealed);
    }

    // ================================================================
    //  Public View: Election Status
    // ================================================================

    /**
     * @notice Returns a human-readable string for the current election state.
     * @return status "NOT_STARTED", "ACTIVE", or "ENDED".
     */
    function getElectionStatus() external view returns (string memory status) {
        if (electionState == ElectionState.NOT_STARTED) return "NOT_STARTED";
        if (electionState == ElectionState.ACTIVE)      return "ACTIVE";
        return "ENDED";
    }

    /**
     * @notice Returns aggregate election metadata.
     * @return state          Current ElectionState enum value.
     * @return startTime      Block timestamp when election started (0 if not started).
     * @return endTime        Block timestamp when election ended (0 if not ended).
     * @return totalVotes     Total votes tallied so far.
     */
    function getElectionInfo()
        external
        view
        returns (
            ElectionState state,
            uint256       startTime,
            uint256       endTime,
            uint256       totalVotes
        )
    {
        return (electionState, electionStartTime, electionEndTime, totalVotesCast);
    }

    // ================================================================
    //  Public View: Results & Winner Declaration
    // ================================================================

    /**
     * @notice Declares the winner(s) and returns vote percentages.
     * @dev    Handles ties: if multiple candidates share the highest vote count,
     *         all tied candidate IDs are returned.
     *         Uses basis points (1/10000) for percentage precision without
     *         floating-point arithmetic.
     *         Only callable after the election has ENDED.
     *
     * @return winnerIds     Array of winning candidate IDs (usually length 1;
     *                       length > 1 indicates a tie).
     * @return winnerNames   Names of the winner(s).
     * @return basisPoints   Vote percentages in basis points (e.g., 5000 = 50%).
     *                       Array is always length CANDIDATE_COUNT.
     */
    function declareWinner()
        external
        view
        onlyAfterEnded
        returns (
            uint8[]  memory winnerIds,
            string[] memory winnerNames,
            uint256[CANDIDATE_COUNT] memory basisPoints
        )
    {
        require(totalVotesCast > 0, "Election: no votes cast");

        // --- Compute percentages ----------------------------------------
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            basisPoints[i] = (_candidates[i].voteCount * 10_000) / totalVotesCast;
        }

        // --- Find the highest vote count --------------------------------
        uint256 maxVotes = 0;
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            if (_candidates[i].voteCount > maxVotes) {
                maxVotes = _candidates[i].voteCount;
            }
        }

        // --- Collect all candidates sharing the maximum -----------------
        uint8 tieCount = 0;
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            if (_candidates[i].voteCount == maxVotes) tieCount++;
        }

        winnerIds   = new uint8[](tieCount);
        winnerNames = new string[](tieCount);
        uint8 idx   = 0;
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            if (_candidates[i].voteCount == maxVotes) {
                winnerIds[idx]   = i;
                winnerNames[idx] = _candidates[i].name;
                idx++;
            }
        }
    }

    /**
     * @notice Returns the raw vote count for each candidate.
     * @return counts Fixed-size array of vote counts indexed by candidateId.
     */
    function getVoteCounts()
        external
        view
        returns (uint256[CANDIDATE_COUNT] memory counts)
    {
        for (uint8 i = 0; i < CANDIDATE_COUNT; i++) {
            counts[i] = _candidates[i].voteCount;
        }
    }

    // ================================================================
    //  Utility: Commit-Reveal Helper (off-chain use)
    // ================================================================

    /**
     * @notice Computes the commitment hash for a given candidateId + secret.
     * @dev    Convenience function for front-end integration. The voter calls
     *         this (or computes it off-chain) before calling commitVote().
     * @param  candidateId The candidate index (0–2).
     * @param  secret      A random 32-byte salt kept private by the voter.
     * @return commitment  keccak256(abi.encodePacked(candidateId, secret)).
     */
    function computeCommitment(uint8 candidateId, bytes32 secret)
        external
        pure
        validCandidate(candidateId)
        returns (bytes32 commitment)
    {
        return keccak256(abi.encodePacked(candidateId, secret));
    }
}
