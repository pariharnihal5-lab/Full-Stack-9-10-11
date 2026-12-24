
const Student = () => {
  const Subjects = ["Html", "css", "js", "bootstrap", "react"];

  const studentData = [
    {
      name: "Abc",
      subject: "html",
    },
    {
      name: "def",
      subject: "css",
    },
    {
      name: "hij",
      subject: "js",
    },
    {
      name: "klm",
      subject: "Bootstrap",
    },
    {
      name: "nop",
      subject: "react",
    },
  ];
  return (
    <>
      <div>Student</div>

      <div>{Subjects[0]}</div>
      <div>{Subjects[1]}</div>
      <div>{Subjects[2]}</div>
      <div>{Subjects[3]}</div>
      <div>{Subjects[4]}</div>

      <ul>
        {studentData.map((item, idx) => (
          <li key={idx}>
            {item.name} learnig {item.subject}
          </li>
        ))}
      </ul>
    </>
  );
};

export default Student;