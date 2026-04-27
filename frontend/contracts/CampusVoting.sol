// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CampusVoting
 * @notice On-chain voting system for campus elections
 * @dev Deploy this contract and set the address in VITE_CONTRACT_ADDRESS
 */
contract CampusVoting {
    // ── Types ─────────────────────────────────────────────────────────────────
    enum ElectionState { NotStarted, Active, Ended }

    struct Candidate {
        uint256 id;
        string name;
        string manifesto; // IPFS CID or URL
        uint256 voteCount;
    }

    // ── State ─────────────────────────────────────────────────────────────────
    address public owner;
    ElectionState public electionState;
    uint256 public electionEndTime;

    Candidate[] private _candidates;
    mapping(address => bool) private _whitelist;
    mapping(address => bool) private _voted;

    // ── Events ────────────────────────────────────────────────────────────────
    event Voted(address indexed voter, uint256 indexed candidateId);
    event ElectionStarted(uint256 endTime);
    event ElectionEnded();
    event VoterAdded(address indexed voter);

    // ── Modifiers ─────────────────────────────────────────────────────────────
    modifier onlyOwner() {
        require(msg.sender == owner, "Not contract owner");
        _;
    }

    modifier onlyActive() {
        require(electionState == ElectionState.Active, "Election not active");
        require(block.timestamp < electionEndTime, "Election time expired");
        _;
    }

    // ── Constructor ───────────────────────────────────────────────────────────
    constructor(
        string[] memory names,
        string[] memory manifestos
    ) {
        require(names.length == manifestos.length, "Mismatched arrays");
        owner = msg.sender;
        electionState = ElectionState.NotStarted;

        for (uint256 i = 0; i < names.length; i++) {
            _candidates.push(Candidate({
                id: i,
                name: names[i],
                manifesto: manifestos[i],
                voteCount: 0
            }));
        }
    }

    // ── Admin functions ───────────────────────────────────────────────────────
    function startElection(uint256 durationInMinutes) external onlyOwner {
        require(electionState == ElectionState.NotStarted, "Election already started");
        require(durationInMinutes > 0, "Duration must be > 0");
        electionState = ElectionState.Active;
        electionEndTime = block.timestamp + (durationInMinutes * 60);
        emit ElectionStarted(electionEndTime);
    }

    function endElection() external onlyOwner {
        require(electionState == ElectionState.Active, "Election not active");
        electionState = ElectionState.Ended;
        emit ElectionEnded();
    }

    function addVoters(address[] calldata voters) external onlyOwner {
        for (uint256 i = 0; i < voters.length; i++) {
            _whitelist[voters[i]] = true;
            emit VoterAdded(voters[i]);
        }
    }

    // ── Voting ────────────────────────────────────────────────────────────────
    function vote(uint256 candidateId) external onlyActive {
        require(_whitelist[msg.sender], "Not whitelisted");
        require(!_voted[msg.sender], "Already voted");
        require(candidateId < _candidates.length, "Invalid candidate");

        _voted[msg.sender] = true;
        _candidates[candidateId].voteCount++;
        emit Voted(msg.sender, candidateId);
    }

    // ── View functions ────────────────────────────────────────────────────────
    function getCandidates() external view returns (Candidate[] memory) {
        return _candidates;
    }

    function hasVoted(address voter) external view returns (bool) {
        return _voted[voter];
    }

    function isWhitelisted(address voter) external view returns (bool) {
        return _whitelist[voter];
    }

    function getWinner() external view returns (
        uint256 winnerId,
        string memory winnerName,
        uint256 winnerVotes
    ) {
        require(electionState == ElectionState.Ended, "Election not ended");
        require(_candidates.length > 0, "No candidates");

        uint256 maxVotes = 0;
        uint256 winnerIndex = 0;
        for (uint256 i = 0; i < _candidates.length; i++) {
            if (_candidates[i].voteCount > maxVotes) {
                maxVotes = _candidates[i].voteCount;
                winnerIndex = i;
            }
        }

        Candidate memory winner = _candidates[winnerIndex];
        return (winner.id, winner.name, winner.voteCount);
    }
}
