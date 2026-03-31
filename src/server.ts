import app from './app';
import { config } from './config';

const PORT = config.PORT;
// Используем 0.0.0.0 для прослушивания на всех интерфейсах
// Это позволит обращаться и по localhost, и по IP адресу
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  console.log(`🌐 Accessible at:`);
  console.log(`   - http://localhost:${PORT}`);
  console.log(`   - http://192.168.10.98:${PORT}`);
  console.log(`📊 Environment: ${config.NODE_ENV}`);
  console.log(`📖 Swagger docs: http://localhost:${PORT}/api-docs`);
});