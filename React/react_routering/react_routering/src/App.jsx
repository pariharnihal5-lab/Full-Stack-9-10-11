import Header from "./component/Header";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import { BrowserRouter,Routes,Route} from "react-router-dom";
const App = () => {
  return (
    <>
      <BrowserRouter>
       <Header />

       <Routes>
         <Route path="/" element={} />
         <Route path="/" element={} />
         <Route path="/" element={} />
       </Routes>
      </BrowserRouter>
      <Login />
      <Register />
    </>
  );
};

export default App;