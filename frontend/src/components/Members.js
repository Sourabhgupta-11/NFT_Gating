import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import "../App.css"

const Members = () => {
  const navigateTo = useNavigate();

  useEffect(() => {
    const socket = io("http://localhost:5000");

    const wallet = localStorage.getItem("wallet"); 
    // OR from context / auth state

    socket.on("connect", () => {
      console.log("Connected to socket");
      socket.emit("registerWallet", wallet.toLowerCase());  //This sends message to server: “Hey server, I am wallet 0xABC”
    });

    socket.on("nftUpdated", (data) => {
      if (data.userNFTs < 1) {
        alert("You have been logged out. NFT access revoked.");
        navigateTo("/home");
      }
    });

    return () => socket.disconnect();
  }, [navigateTo]);

  return(
  <div className="card">
      <h1>Members Area 🔒</h1>
      <p>Welcome! You currently own the required NFT.</p>
    </div>
  );
};

export default Members;
