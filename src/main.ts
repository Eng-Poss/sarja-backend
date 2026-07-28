import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';


async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors({
    origin: [
      'http://localhost:5173',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new HttpExceptionFilter(),
    new PrismaExceptionFilter()
  );
  app.useStaticAssets(join(process.cwd(), 'uploads'),{
    prefix:'/uploads/',
  });
const config = new DocumentBuilder()
  .setTitle('Sarja API')
  .setDescription(
      'Real Estate and Cars Marketplace API',
  )
  .setVersion('1.0')
  .addBearerAuth(
      {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
      },
      'access-token',
  )
  .build();


const document = SwaggerModule.createDocument(
  app,
  config,
  {
      ignoreGlobalPrefix: false,
  },
);
  SwaggerModule.setup(
  'api/docs',
  app,
  document,
  {
      customCss: `
          .models {
              display: none !important;
          }
      `,
  },
);
console.log('Starting server...');
  await app.listen(process.env.PORT ?? 3000);

  console.log(
    `Server running on ${process.env.PORT}`
  );
}


bootstrap();