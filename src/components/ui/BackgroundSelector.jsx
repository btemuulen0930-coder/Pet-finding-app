"use client";

import { useEffect, useState } from "react";

const backgrounds = [
  { name: "Ocean", value: "#DCEEFF" },
  { name: "Sky", value: "#DFF4FF" },
  { name: "Mint", value: "#DFF7E8" },
  { name: "Forest", value: "#DDEBDD" },
  { name: "Lavender", value: "#EAE2FF" },
  { name: "Rose", value: "#FFE1E8" },
  { name: "Peach", value: "#FFE8D6" },
  { name: "Sand", value: "#F5EBD7" },
  { name: "Slate", value: "#E5E7EB" },
  { name: "Midnight", value: "#DDE3F0" },
];


export default function BackgroundSelector({ children }) {

  const [backgroundIndex, setBackgroundIndex] = useState(0);


  useEffect(() => {

    const saved = localStorage.getItem("background");

    if (saved !== null) {
      setBackgroundIndex(Number(saved));
    }

  }, []);


  function changeBackground(e) {

    const value = Number(e.target.value);

    setBackgroundIndex(value);

    localStorage.setItem(
      "background",
      value.toString()
    );

  }


  return (
    <main
      className="relative min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: backgrounds[backgroundIndex].value
      }}
    >

      <select
        value={backgroundIndex}
        onChange={changeBackground}
        className="absolute bottom-4 left-4 z-50 rounded-md border bg-white px-3 py-2"
      >

        {backgrounds.map((bg,index)=>(
          <option
            key={bg.name}
            value={index}
          >
            {bg.name}
          </option>
        ))}

      </select>


      {children}

    </main>
  );
}