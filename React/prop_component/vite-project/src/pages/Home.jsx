import StudentDetails from "../components/StudentDetails";
import CourseCard from "../components/CourseCard";
const Home = ()=>{

    const Course={
        Cname:"Java Full Stack Development",
        Cduration:"200hrs",
    };

    return(
        <>
            <div>This is home page</div>
            <StudentDetails Name="ABCD" Age="19" />
            <StudentDetails Name="EFGH" Age="20" />
            <StudentDetails Name="IJKL" Age="21" />

            <CourseCard Course={RSTCourse} />
        </>

    );

};
export default Home;