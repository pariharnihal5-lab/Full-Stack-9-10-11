async function getNewJoke(){
    try{
        const response = await fetch("https://v2.jokeapi.dev/joke/Any"

        );
    
    const data = await response.json();
    document.getElementById("setup").innerText = data.setup;
    document.getElementById("delivery").innerText = data.delivery;

    }
    catch(e){
        console.log(e.message);
    }finally{
        console.log("API calling done")
    }
}