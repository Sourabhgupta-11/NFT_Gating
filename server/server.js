/*
1. METAMASK: click which account you want to choose
2. TERMINAL: We run both server and frontend 
3. SERVER.JS: now io.on(connection) is active and looking for client to connect (means it connect whenver in frontend io("http://localhost:5000") run)  , also create contract instance so we can use contract function wherever needed
4. CONNECT.JS: In Connect.js there is connect button, when clicked connectWallet is called and that account is connected & passed in state variable {state:address} -> we redirected to /home page
5. HOME.JS: In Home page there is reveal button which call revealmsg function
6. HOME.JS & SERVER.JS: In revealmsg we get account by location.state.address and then call (http://localhost:5000/members(backend), in req.body we pass that address in from varaible (from:address))
7. HOME.JS: from that we get response , if response.NFT>0 in localstorage a wallet variable is set by account value (wallet:account) and then we get navigated to http://localhost:3000/member page(frontend)
8. MEMBERS.JS: Now when we reach members page a socket server-client connection is set up as [ io("http://localhost:5000") ] is in members page (for confirmation: we log socket.id whenever server-client socket connect is set up)
9. MEMBERS.JS: we get wallet value from localstorage and store it in wallet variable
10. MEMBERS.JS: on socket.on(connect) socket.emit(registerWallet) is called and wallet value is passed
11. SERVER.JS: Now it goes to server.js and run socket.on(registerWallet) where socket.join(wallet) run
    (from 8-11 client-server socket connection is being set up & this socket is put into room named after that wallet address)

*12. Now we use Quicknode & Ngrok for webhook , why webhooks? because if someone is on member page and he tranfer his nft to someone and is left with nothing then he should be logged out & get redirected to home page so webhook is used to monitor our contract continuously means whenver we tranfer nft, tranfer function of that contract is called , means there is change in blockchain data & that info should reach to server so that server can make changes in frontend
13. NGROK: Firstly we use Ngrok : tool that takes a web server running on your local computer (localhost) and makes it instantly accessible to anyone on the internet via a secure URL. Eg we use https://unsinuate-nomological-anglea.ngrok-free.dev to access our localhost on internet
14. NGROK: Whats use of ngrok? it is used in quicknode
15. QUICKNODE: In Quicknode we use webhook service->we use parsed contract events. there we fill contract abi(eg tranfer event of that contract abi), contract address, in webhook url we fill that ngrokurl/api & simply create webhook
16. QUICKNODE: Whats webhook url doing eg: http://localhost:5000/webhook/nft-tranfer is our api in backend now in quicknode we just cant pass that localhost url as quicknode doesnt get it what it is, therefore we use ngrok to make our localhost public over internet and so it can be recognised by quicknode so in webhook url we pass https://unsinuate-nomological-anglea.ngrok-free.dev/webhook/nft-transfer   (ngrok map http://localhost:5000->https://unsinuate-nomological-anglea.ngrok-free.dev)
17. Now whenver tranfer function is called on blockchain quicknode calls /webhook/nft-tranfer in backend
18. SERVER.JS: In webhook/nft-transfer socket of "from" & "to" is called and it emit nftupdated with from & to address , now it goes to client
19. MEMBER.JS: that socket.on(nftUpdated) is called and checks if data.NFT<1 (data="from" or "to" address) then give alert and navigate to home page
*/

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const ethers = require("ethers");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors({ origin: "http://localhost:3000" }));

const PORT = 5000;

// ---------- HTTP + SOCKET SERVER ----------
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// ---------- SOCKET ----------
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("registerWallet", (wallet) => {  //after socket.emit(registerWallet) run this function runs
    socket.join(wallet.toLowerCase()); //Put this socket into the room named after this wallet address.”
    console.log("Wallet registered:", wallet);
  });
});

// ---------- BLOCKCHAIN ----------
const contractAddress = "0x4c71035a5fB2863B1221C6cb84AD0839f4d79C78";
const ABI = require("./MyNFT.json").abi;

const provider = new ethers.JsonRpcProvider(
  "https://boldest-purple-energy.ethereum-sepolia.quiknode.pro/beefd0517a0ff69294f035018f5c0cf38d6aad64/"
);


const contract = new ethers.Contract(contractAddress, ABI, provider);

const fetchNFT = async (account) => {
  const balance = await contract.balanceOf(account);
  return Number(balance);
};

// ---------- ROUTES ----------
app.post("/members", async (req, res) => {
  try {
    const account = req.body.from;
    const numNFT = await fetchNFT(account);

    if (numNFT > 0) {
      res.status(200).json({ NFTs: numNFT });
    } else {
      res.status(400).json({ msg: "Not enough NFT" });
    }
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/", (req, res) => {
  res.send("Hello");
});

// ---------- WEBHOOK ----------
app.post("/webhook/nft-transfer", async (req, res) => {  //whenever contract tranfer function called
  try {
    const events = req.body.result;

    for (const evt of events) {
        const from = evt.from.toLowerCase();
        const to = evt.to.toLowerCase();

        if (from !== ethers.ZeroAddress) {
        const fromNFTs = await fetchNFT(from);
        io.to(from).emit("nftUpdated", { userNFTs: fromNFTs });
        }

        if (to !== ethers.ZeroAddress) {
        const toNFTs = await fetchNFT(to);
        io.to(to).emit("nftUpdated", { userNFTs: toNFTs });
        }

    }
    res.status(200).json({ msg: "Webhook processed" });
  } 
  catch (err) {
    console.error(err);
    res.status(500).json({ error: "Webhook failed" });
  }
});

// ---------- START ----------
server.listen(PORT, () => {
  console.log("Server + Socket.IO running on port 5000");
});
