import { App as AntApp } from 'antd';
import { ThemeProvider } from './context';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { AppRouter } from './app/router/routes';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <AntApp>
            <AppRouter />
          </AntApp>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
