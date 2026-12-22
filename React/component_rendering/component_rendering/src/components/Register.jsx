const Register = () => {
  function takeinput(e) {
    console.log(e.target.value);
    console.log(e.type);
    console.log(e.target);
    console.log(e.currentTarget);
  }

  let a = 11;
  let b = 22;

  return (
    <>
      <div>Register</div>

      <input type="text" name="sometext" onChange={takeinput} />

      {a === 10 && b === 20 ? <p>Value of a is {a}</p> : <p>A for Apple</p>}

      
    </>
  );
};

export default Register;