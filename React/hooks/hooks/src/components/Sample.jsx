import { useEffect, useState } from "react";

const Sample = () => {
  const [text2, setText2] = useState("this is text");
  const [text, setText] = useState("NULL");
  const [text3, setText3] = useState("NULL");

  function taketext(e) {
    setText(e.target.value);
  }

  useEffect(() => {
    console.log(text2 + Math.floor(Math.random() * 10));
  }, [text3]);

  return (
    <>
      <div>Sample</div>
      <input
        type="text"
        name="sometext"
        id="someText"
        className="border"
        onChange={taketext}
      />
      <input
        type="text3"
        name="sometext"
        id="someText"
        className="border"
        onChange={(e) => setText3(e.target.value)}
      />

      <p>{text}</p>
    </>
  );
};

export default Sample;