import fs from 'fs';
import { Wallet } from "@ethereumjs/wallet"

const keyPath = 'private.key';

if (fs.existsSync(keyPath)) {
    console.log(`File "${keyPath}" already exists. Aborting.`);
    process.exit(0);
  }
  
  const wallet = Wallet.generate();
  const privateKey = wallet.getPrivateKey();
  
  fs.writeFileSync(keyPath, privateKey);
  console.log('Address:', wallet.getAddressString());


  /*
  IMPORTANT: This file is only to create a wallet key for Phase 1 dev purposes. 
  DO NOT SHARE THE KEY CREATED.
  This script is only to be run when there is no private key.
  The private key is not supposed to be uploaded on github.
  Keep the key on your local device and maybe have a screenshot/notepad file with it.
  The wallet will be topped up by Kaolin.
  */