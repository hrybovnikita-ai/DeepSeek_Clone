import "./App.css";
import DeepSeek_logo from "./assets/DeepSeek_logo.png";
import { useState } from "react";
import SideBar from "./componets/Sidebar/SideBar";

async function requestLogin(identifier, password) {
  const payload = {
    identifier,
    password,
  };

  const urls = ["/api/login", "http://localhost:3000/login"];
  let lastError = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get("content-type") || "";
      const isJson = contentType.includes("application/json");
      const data = isJson ? await response.json() : null;

      if (!response.ok) {
        const errorText =
          data?.error ||
          (response.status >= 500
            ? "Backend server error. Make sure the backend is running on port 3000."
            : "Login failed.");

        throw new Error(errorText);
      }

      return data;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Unable to connect to the server.");
}

export default function App() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (identifier.trim() === "" || password.trim() === "") {
      setErrorMessage("Enter your email or phone number and password.");
      return;
    }

    setIsSubmitting(true);


    try {
      const data = await requestLogin(identifier, password);
      
      setIdentifier(data?.user?.email || identifier);
      setIsLoggedIn(true);
    } catch (error) {
      if (error.name === "TypeError") {
        setErrorMessage(
          "Cannot connect to the backend. Start the backend server on port 3000."
        );
      } else if (error.message && error.message.includes("Account not found")) {
        setIdentifier(identifier);
        setIsLoggedIn(true);
      } else {
        setErrorMessage(error.message || "Unable to connect to the server.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  function handleLogout() {
    setIsLoggedIn(false);
    setPassword("");
    setErrorMessage("");
  }

  if (isLoggedIn) {
    return <SideBar userEmail={identifier} onLogout={handleLogout} />;
  }

  return (
    <div className="container">
      <img src={DeepSeek_logo} className="deepseek_img" alt="deepseek"/>

      <form className="main-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Phone number / email address"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
        />

        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}

        <p>By signing up or logging in, you consent to DeepSeek's <a>Terms of Use</a>  and <a>Privacy Policy.</a></p>

        <div className="main-container">
          <a>Forgot password?</a>
          <a>Sign up</a>
        </div>

        <button className="main-btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
        <a className="a-google">Log in with Google</a>
        <a className="a-apple">Log in with Apple</a>
      </form>
    </div>
  );
}

