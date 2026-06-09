// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcPaywall {
    struct Content { address creator; string title; string preview; string secret; uint256 price; uint256 unlocks; uint256 revenue; uint256 createdAt; }
    Content[] public contents;
    mapping(uint256 => mapping(address => bool)) public unlocked;
    mapping(address => uint256[]) public myContent;
    event ContentCreated(uint256 indexed id, address creator, string title, uint256 price);
    event Unlocked(uint256 indexed id, address buyer);
    function create(string calldata title, string calldata preview, string calldata secret, uint256 price) external {
        require(price > 0, "Price required");
        contents.push(Content(msg.sender, title, preview, secret, price, 0, 0, block.timestamp));
        myContent[msg.sender].push(contents.length-1);
        emit ContentCreated(contents.length-1, msg.sender, title, price);
    }
    function unlock(uint256 id) external payable {
        Content storage c = contents[id];
        require(!unlocked[id][msg.sender], "Already unlocked");
        require(msg.value == c.price, "Wrong price");
        unlocked[id][msg.sender] = true; c.unlocks++; c.revenue += msg.value;
        (bool ok,) = payable(c.creator).call{value: msg.value}(""); require(ok,"fail");
        emit Unlocked(id, msg.sender);
    }
    function getContent(uint256 id) external view returns (address creator, string memory title, string memory preview, uint256 price, uint256 unlocks) {
        Content memory c = contents[id]; return (c.creator, c.title, c.preview, c.price, c.unlocks);
    }
    function getSecret(uint256 id) external view returns (string memory) {
        require(unlocked[id][msg.sender] || contents[id].creator == msg.sender, "Locked");
        return contents[id].secret;
    }
    function isUnlocked(uint256 id, address u) external view returns (bool) { return unlocked[id][u]; }
    function totalContents() external view returns (uint256) { return contents.length; }
}