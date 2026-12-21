const CourseCard = (CourseData)=>{
    return(
        <>
            <div className="border m-3 p-5 rounded">
                <div>Course Card </div>
                <p>
                    <span>Course Name</span>
                    <span>{CourseData.Name}</span>

                </p>
                <p>
                    <span>Course Duration</span>
                    <span>{CourseData.Duration}</span>

                </p>

            </div>
        </>
    );
};
export default CourseCard;