import React from "react";
import {createRoot} from "react-dom/client";
import "./style.css";
import {ThemeToggle} from "./ThemeToggle";
import {ProjectMap} from "./ProjectMap";

function MapPage(){
  return <div className="km-page">
    <a className="skip" href="#map-content">Skip to the project map</a>
    <header className="frame km-page-header">
      <a className="km-home" href="/"><img src="/mark.svg" width="28" height="28" alt=""/> Kara Design</a>
      <ThemeToggle/>
    </header>
    <main id="map-content" tabIndex={-1}><ProjectMap/></main>
    <footer className="frame km-page-footer">
      <a href="/#work"><span aria-hidden="true">&#8592;</span> Back to Selected Work</a>
      <span>Muhammad Zein Akbar</span>
    </footer>
  </div>;
}
createRoot(document.getElementById("map-root")!).render(<MapPage/>);
