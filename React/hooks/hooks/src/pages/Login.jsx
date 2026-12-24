
import { useState } from "react";

const Login = () => {

  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    const LoginDataPacket = {
      userName: userName,
      password: password,
    };

    console.log("Login Successful", LoginDataPacket);
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-gray-100">

      <div className="bg-white p-8 rounded-xl shadow-lg w-96">

        <h1 className="text-3xl font-bold text-center text-blue-600 mb-6">
          Login Page
        </h1>

        <form onSubmit={handleSubmit}>

       
          <label>Username</label>

          <input
            type="text"
            name="userName"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Enter your Username"
            className="border p-3 w-full rounded-lg mb-4"
          />

          
          <label>Password</label>

          <input
            type="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your Password"
            className="border p-3 w-full rounded-lg mt-2"
          />

         
          <button
            type="submit"
            className="bg-blue-600 text-white p-3 w-full rounded-lg hover:bg-blue-700 m-2"
          >
            Login
          </button>

        </form>

      </div>
    </div>
  );
};

export default Login;