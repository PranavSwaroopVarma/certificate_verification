// scripts/store-hash.js
const hre = require("hardhat");

async function main() {
  const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const CertificateStorage = await hre.ethers.getContractFactory("CertificateStorage");
  const storage = await CertificateStorage.attach(contractAddress);

  const certKey = "STU0101-23";
  const expectedHash = "1c9dc651434b0e92fc0a0b71e0b6f87f930d99ca5d7710c4e2b5e363de888498";

  console.log(`Storing hash for ${certKey}...`);
  const tx = await storage.storeCertificateHash(certKey, expectedHash);
  await tx.wait();
  console.log("Hash stored successfully! Tx hash:", tx.hash);

  const storedHash = await storage.getCertificateHash(certKey);
  console.log("Retrieved stored hash from contract:", storedHash);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
