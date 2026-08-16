/**
 * Standalone deploy script — uses ethers v5 directly (no Hardhat runtime needed).
 * Deploys CertificateStorage to the local Hardhat node at 127.0.0.1:8545.
 * 
 * Run with: node scripts/deploy-standalone.js
 */
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  // Connect to local Hardhat node
  const provider = new ethers.providers.JsonRpcProvider("http://127.0.0.1:8545");

  // Use Hardhat account #0 private key (the default deployer)
  const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const wallet = new ethers.Wallet(privateKey, provider);

  console.log("Deploying from account:", wallet.address);

  // Load compiled artifact
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "CertificateStorage.sol",
    "CertificateStorage.json"
  );

  if (!fs.existsSync(artifactPath)) {
    console.error("ERROR: Compiled artifact not found. Run 'npx hardhat compile' first.");
    process.exit(1);
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  // Deploy
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  console.log("Deploying CertificateStorage...");
  const contract = await factory.deploy();
  await contract.deployed();

  console.log("");
  console.log("=================================================");
  console.log("CertificateStorage deployed to:", contract.address);
  console.log("=================================================");
  console.log("");
  console.log("Update application.properties with:");
  console.log(`web3.contract.address=${contract.address}`);

  // Quick verification — store and read a test hash
  console.log("");
  console.log("Running quick verification test...");
  const tx = await contract.storeCertificateHash("TEST-KEY", "test-hash-12345");
  await tx.wait();
  const storedHash = await contract.getCertificateHash("TEST-KEY");
  console.log("Stored hash:", storedHash);
  console.log("Test", storedHash === "test-hash-12345" ? "PASSED ✅" : "FAILED ❌");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error.message);
    process.exit(1);
  });
