"use client"
import { useEffect } from 'react';

export default function DevToolsWelcome() {
  useEffect(() => {
    let devtoolsOpen = false;
    let hasShownMessage = false;
    let checkInterval: any = null;

    // Method 1: Using window size detection
    const detectDevTools = () => {
      const threshold = 160;
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;

      if ((widthThreshold || heightThreshold) && !devtoolsOpen) {
        devtoolsOpen = true;
        if (!hasShownMessage) {
          showWelcomeMessage();
          hasShownMessage = true;
        }
      } else if (!(widthThreshold || heightThreshold) && devtoolsOpen) {
        devtoolsOpen = false;
      }
    };

    // Show the welcome message
    function showWelcomeMessage() {
      console.log(`
%c
        /\\___/\\
       /       \\
      /  ^   ^  \\
     |     >     |
     |   \\___/   |
      \\  /|||\\  /
       \\/||||||\\/
         |||||
         |||||

%c ███████╗██╗███╗   ██╗ ██████╗ ██████╗ ██╗      █████╗ ██╗   ██╗
%c ╚══███╔╝██║████╗  ██║██╔════╝ ██╔══██╗██║     ██╔══██╗╚██╗ ██╔╝
%c   ███╔╝ ██║██╔██╗ ██║██║  ███╗██████╔╝██║     ███████║ ╚████╔╝
%c  ███╔╝  ██║██║╚██╗██║██║   ██║██╔═══╝ ██║     ██╔══██║  ╚██╔╝
%c ███████╗██║██║ ╚████║╚██████╔╝██║     ███████╗██║  ██║   ██║
%c ╚══════╝╚═╝╚═╝  ╚═══╝ ╚═════╝ ╚═╝     ╚══════╝╚═╝  ╚═╝   ╚═╝

%c           G A M E   S T U D I O S

%c            Built with passion by developers, for developers
`,
        'color: #E84E27; font-weight: bold;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #E84E27; font-weight: bold; font-size: 10px;',
        'color: #888; font-weight: bold; font-size: 12px; letter-spacing: 2px;',
        'color: #666; font-style: italic; font-size: 11px;'
      );

      console.log('%c🎮 Looking for something? Join our team!',
        'color: #E84E27; font-size: 12px; font-weight: bold;'
      );

      console.log('%c💼 VNG Careers: https://career.vng.com.vn',
        'color: #666; font-size: 11px;'
      );
    }

    // Start checking for devtools
    checkInterval = setInterval(detectDevTools, 1000);


    // Initial check after component mount
    setTimeout(() => {
      if (!hasShownMessage) {
        detectDevTools();
      }
    }, 1000);

    // Cleanup
    return () => {
      if (checkInterval) {
        clearInterval(checkInterval);
      }
    };
  }, []);

  // This component doesn't render anything visible
  return null;
}

// Example usage in your App:
// import DevToolsWelcome from './DevToolsWelcome';
//
// function App() {
//   return (
//     <>
//       <DevToolsWelcome />
//       {/* Your other components */}
//     </>
//   );
// }