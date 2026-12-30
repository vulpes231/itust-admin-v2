import React from "react";
import { Link } from "react-router-dom";

const Welcome = () => {
  return (
    <div>
      <div className="d-flex flex-column align-items-center justify-content-center p-5">
        <h1>Welcome Admin</h1>
        <Link to={"/login"}>Go to login</Link>
      </div>
    </div>
  );
};

export default Welcome;
