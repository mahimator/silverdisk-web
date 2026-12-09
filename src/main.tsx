import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import gsap from 'gsap';

gsap.defaults({ ease: 'power2.out' });

const mount = document.getElementById('root');
if (!mount) {
  throw new Error('Silver Disc app root was not found.');
}

createRoot(mount).render(<App />);
