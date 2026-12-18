import {createRoot} from 'react-dom/client';
import Home from '../app/page';
// Do not use StrictMode: the pairing fragment is deliberately consumed once.
createRoot(document.getElementById('root')!).render(<Home/>);
