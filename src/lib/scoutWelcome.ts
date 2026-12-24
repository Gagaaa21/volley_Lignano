/** Riquadro «Prima volta con lo Scout?» (ScoutWelcome): chi l'ha chiuso, su quel dispositivo. */
export const SCOUT_WELCOME_STORAGE_KEY = "vl-scout-welcome-dismissed";

/** Nel <head>, come quello del tema: segna su <html> che il riquadro è già stato chiuso, prima che la pagina si disegni (globals.css lo nasconde). */
export const SCOUT_WELCOME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${SCOUT_WELCOME_STORAGE_KEY}")==="1")document.documentElement.dataset.scoutWelcomeOff=""}catch(e){}})();`;
