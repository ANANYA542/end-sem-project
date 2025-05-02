import React, { useState } from "react";
import PocketBase from "pocketbase";
import "./AuthDialog.css";

const pb = new PocketBase("http://127.0.0.1:8090");

const AuthDialog = ({ isOpen, onClose, mode, onSwitchMode }) => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (mode === "signup") {
        if (formData.password !== formData.confirmPassword) {
          alert("Passwords do not match!");
          return;
        }

        const data = {
          email: formData.email,
          emailVisibility: true,
          password: formData.password,
          passwordConfirm: formData.confirmPassword,
          name: formData.email.split("@")[0],
        };

        const record = await pb.collection("users").create(data);
        await pb.collection("users").requestVerification(formData.email);

        alert("Sign-up successful. Please verify your email.");
      } else {
        const authData = await pb
          .collection("users")
          .authWithPassword(formData.email, formData.password);

        alert("Login successful!");
        console.log("User:", authData.record);
      }

      onClose();
    } catch (error) {
      console.error("Auth error:", error);
      alert(error.message || "Something went wrong.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="dialog-overlay">
      <div className="dialog-box">
        <button className="close-button" onClick={onClose}>
          ×
        </button>
        <h2>{mode === "login" ? "Login" : "Sign Up"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          {mode === "signup" && (
            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          )}
          <button type="submit" className="submit-button">
            {mode === "login" ? "Login" : "Sign Up"}
          </button>
        </form>
        <p className="switch-mode">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}
          <button onClick={onSwitchMode} className="switch-button">
            {mode === "login" ? "Sign Up" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthDialog;
