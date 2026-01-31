import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../App.css"

const Home = () => {
  const navigateTo = useNavigate();
  const location = useLocation();

  const revealMsg = async () => {
    try {
      const account = location.state?.address;

      if (!account) {
        alert("Wallet not connected. Please connect your wallet first.");
        return;
      }

      console.log("Wallet:", account);

      const res = await fetch("http://localhost:5000/members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: account.toLowerCase() }),
      });

      const data = await res.json();

      if (res.ok && data.NFTs > 0) {
        localStorage.setItem("wallet", account);

        navigateTo("/members");
      } else {
        alert("Sorry! You don't have enough NFTs to access this page.");
      }
    } catch (error) {
      console.error("Reveal error:", error);
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="card">
      <h1>NFT Gated App</h1>
      <p>Access exclusive content by holding our NFT.</p>
      <button className="btn" onClick={revealMsg}>
        Reveal Message
      </button>
    </div>
  );
};

export default Home;
