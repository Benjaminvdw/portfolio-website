import './App.css'
import BlueBallCursor from './components/BlueBallCursor.jsx'
import HeroWorkStage from './components/HeroWorkStage.jsx'
import About from './components/About.jsx'
import Contact from './components/Contact.jsx'

function App() {
  return (
    <>
      <BlueBallCursor />
      <main>
        <HeroWorkStage />
        <About />
      </main>
      <Contact />
    </>
  )
}

export default App
