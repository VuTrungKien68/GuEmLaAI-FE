"use client";

import { useState } from "react";

interface Props {
  children: React.ReactNode; //Pass children prop (built-in property of React)
  color?: "primary" | "secondary" | "success" | "danger" | "warning" | "info";
  //Check if null then return default string given, return compile error if param is not valid
}

export default function Message() {
  //pass a parameter
  const Name = "Joe";
  const Names = ["Joe", "Jane", "Jack"]; //Each will be defined with a unique key
  const [selectedName, setSelectedName] = useState("");
  const [showToast, setShowToast] = useState(false);

  if (Names.length === 0) {
    //There's better to call this
    return <h1>No Names Found</h1>;
  }
  //<> </> is shorthand for <React.Fragment> </React.Fragment> to avoid unnecessary divs

  const getNameItem = (name: string) => {
    return (
      <li key={name} className="">
        {name} - Item
      </li>
    );
  };

  const getMessage = () => {
    return Names.length === 0 ? <p>No Names Found</p> : null;
  };

  function handleNameClick(name: string) {
    setSelectedName(name);
    setShowToast(true);
    // Auto-hide alert and toast after 3 seconds
    setTimeout(() => {
      setShowToast(false);
    }, 3000);
  }

  return (
    <>
      {/* Toast Component - Shows in top-left corner */}
      {showToast && (
        <div className="toast toast-top toast-start">
          <div className="alert alert-success">
            <span>You clicked on {selectedName}!</span>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {Names.length === 0 ? (
          <div className="alert alert-info">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              className="stroke-current shrink-0 w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <span>No Names Found</span>
          </div>
        ) : null}

        {Names.map((name, index) => (
          <div
            key={name}
            className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => handleNameClick(name)}
          >
            <div className="card-body p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="avatar placeholder">
                    <div className="bg-neutral text-neutral-content rounded-full w-10">
                      <span className="text-sm font-bold">
                        {name.charAt(0)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-base">{name}</h3>
                    <p className="text-sm text-base-content/70">
                      Item #{index + 1}
                    </p>
                  </div>
                </div>
                <div className="badge badge-primary badge-outline">Active</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
