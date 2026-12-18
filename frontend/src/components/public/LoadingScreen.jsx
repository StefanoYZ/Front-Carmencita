import React from 'react';
import logo from '../../assets/external/logo.png';

function DeliveryRoute() {
  return (
    <svg className="public-loader__route" viewBox="0 0 400 112" aria-hidden="true">
      <circle cx="274" cy="34" r="19" fill="#A3CF84" opacity=".38" />
      <path fill="#3C5940" opacity=".1" d="M14 90 94 42l25 14 66-48 62 49 29-14 96 47Z" />
      <path fill="#fff" opacity=".85" d="m153 31 32-23 30 24-22-9-9 7-9-6Z" />
      <path fill="#A3CF84" opacity=".48" d="M9 90Q84 32 173 68T307 64Q350 62 391 90Z" />
      <path fill="#3C5940" opacity=".15" d="M12 90Q83 64 155 81T267 78Q326 57 388 90Z" />
      <g fill="#3C5940" opacity=".55">
        {[42, 58, 121, 297, 313].map((x, i) => (
          <path key={x} transform={`translate(${x} 90) scale(${i % 2 ? 1 : 0.68})`} d="M-2 0v-6h-10l7-12h-4l9-19 9 19H5l7 12H2v6Z" />
        ))}
      </g>
      <path d="M8 91H392" stroke="#3C5940" strokeWidth="3" strokeLinecap="round" />
      <path d="M26 99H374" stroke="#3C5940" opacity=".3" strokeWidth="2" strokeDasharray="14 10" />
      <ellipse cx="361" cy="87" rx="13" ry="2" fill="#3C5940" opacity=".24" />
      <g className="public-loader__pin">
        <path fill="#28A745" stroke="white" strokeWidth="2" d="M361 84s-18-19-18-32a18 18 0 1 1 36 0c0 13-18 32-18 32Z" />
        <circle cx="361" cy="52" r="11" fill="white" />
        <path className="public-loader__check" d="m355 52 4 4 8-8" fill="none" stroke="#28A745" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="public-loader__truck">
        <ellipse cx="61" cy="91" rx="48" ry="3" fill="#212529" opacity=".16" />
        <g className="public-loader__body">
          <path d="M5 53h12M0 61h17M9 69h8" stroke="#28A745" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="21" y="36" width="57" height="41" rx="4" fill="#fff" stroke="#3C5940" strokeWidth="2" />
          <image href={logo} x="23" y="41" width="53" height="27" />
          <path fill="#28A745" d="M22 70h55v6H22zM81 48h14q4 0 6 4l8 14v14H81Z" />
          <path fill="#3C5940" d="M85 52h11l7 13H85Z" />
          <path fill="#fff" d="M104 69h5v5h-5z" />
          <rect x="19" y="76" width="92" height="7" rx="2" fill="#212529" />
        </g>
        {[36, 94].map((x) => (
          <g key={x} transform={`translate(${x} 82)`}>
            <circle r="8" fill="#212529" />
            <circle r="5" fill="#F8F9FA" />
            <path className="public-loader__wheel" d="M-4 0H4M0-4V4" stroke="#6C757D" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function LoadingScreen({ leaving = false }) {
  return (
    <div
      className={`public-loader ${leaving ? 'public-loader--leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Cargando Carmencita Express"
    >
      <div className="public-loader__content">
        <img src={logo} alt="Carmencita Express Cargo" className="public-loader__logo" />
        <DeliveryRoute />
        <p className="public-loader__text">Preparando tu ruta</p>
      </div>
    </div>
  );
}

export default LoadingScreen;
