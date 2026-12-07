/** Runs before paint on the standalone pages, so they open in the reader's saved paper/night theme. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('agentsh-theme')||'paper';document.getElementById('nb').setAttribute('data-theme',t)}catch(e){}})()`;
