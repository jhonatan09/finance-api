import 'dotenv/config';

import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL não foi configurada.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_EMAIL = 'demo@financecontrol.com';
const DEMO_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'FinanceDemo2026!';

const CATEGORY_IDS = {
  salary: '10000000-0000-4000-8000-000000000001',
  housing: '10000000-0000-4000-8000-000000000002',
  food: '10000000-0000-4000-8000-000000000003',
  transport: '10000000-0000-4000-8000-000000000004',
  health: '10000000-0000-4000-8000-000000000005',
  leisure: '10000000-0000-4000-8000-000000000006',
  utilities: '10000000-0000-4000-8000-000000000007',
};

const TRANSACTION_IDS = {
  salary: '20000000-0000-4000-8000-000000000001',
  freelance: '20000000-0000-4000-8000-000000000002',
  rent: '20000000-0000-4000-8000-000000000003',
  groceries: '20000000-0000-4000-8000-000000000004',
  restaurant: '20000000-0000-4000-8000-000000000005',
  transport: '20000000-0000-4000-8000-000000000006',
  health: '20000000-0000-4000-8000-000000000007',
  leisure: '20000000-0000-4000-8000-000000000008',
  utilities: '20000000-0000-4000-8000-000000000009',
};

const currentDate = new Date();

function currentMonthDay(day: number): Date {
  const boundedDay = Math.min(day, currentDate.getDate());

  return new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    boundedDay,
    12,
    0,
    0,
  );
}

async function main(): Promise<void> {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      name: 'Usuário Demonstração',
      password: hashedPassword,
    },
    create: {
      name: 'Usuário Demonstração',
      email: DEMO_EMAIL,
      password: hashedPassword,
    },
  });

  const categories = [
    {
      id: CATEGORY_IDS.salary,
      name: 'Salário',
      description: 'Rendimentos e salários',
    },
    {
      id: CATEGORY_IDS.housing,
      name: 'Moradia',
      description: 'Aluguel e despesas residenciais',
    },
    {
      id: CATEGORY_IDS.food,
      name: 'Alimentação',
      description: 'Mercado e restaurantes',
    },
    {
      id: CATEGORY_IDS.transport,
      name: 'Transporte',
      description: 'Combustível e deslocamentos',
    },
    {
      id: CATEGORY_IDS.health,
      name: 'Saúde',
      description: 'Farmácia e despesas médicas',
    },
    {
      id: CATEGORY_IDS.leisure,
      name: 'Lazer',
      description: 'Entretenimento e assinaturas',
    },
    {
      id: CATEGORY_IDS.utilities,
      name: 'Contas',
      description: 'Internet e serviços essenciais',
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {
        name: category.name,
        description: category.description,
        userId: user.id,
      },
      create: {
        ...category,
        userId: user.id,
      },
    });
  }

  const transactions = [
    {
      id: TRANSACTION_IDS.salary,
      description: 'Salário mensal',
      amount: '7500.00',
      date: currentMonthDay(5),
      type: 'INCOME' as const,
      categoryId: CATEGORY_IDS.salary,
    },
    {
      id: TRANSACTION_IDS.freelance,
      description: 'Projeto freelancer',
      amount: '1200.00',
      date: currentMonthDay(12),
      type: 'INCOME' as const,
      categoryId: CATEGORY_IDS.salary,
    },
    {
      id: TRANSACTION_IDS.rent,
      description: 'Pagamento do aluguel',
      amount: '2100.00',
      date: currentMonthDay(3),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.housing,
    },
    {
      id: TRANSACTION_IDS.groceries,
      description: 'Compras do supermercado',
      amount: '650.00',
      date: currentMonthDay(7),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.food,
    },
    {
      id: TRANSACTION_IDS.restaurant,
      description: 'Almoço e jantar',
      amount: '180.00',
      date: currentMonthDay(13),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.food,
    },
    {
      id: TRANSACTION_IDS.transport,
      description: 'Combustível',
      amount: '260.00',
      date: currentMonthDay(9),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.transport,
    },
    {
      id: TRANSACTION_IDS.health,
      description: 'Farmácia',
      amount: '125.00',
      date: currentMonthDay(11),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.health,
    },
    {
      id: TRANSACTION_IDS.leisure,
      description: 'Assinaturas de streaming',
      amount: '89.90',
      date: currentMonthDay(10),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.leisure,
    },
    {
      id: TRANSACTION_IDS.utilities,
      description: 'Internet residencial',
      amount: '149.90',
      date: currentMonthDay(8),
      type: 'EXPENSE' as const,
      categoryId: CATEGORY_IDS.utilities,
    },
  ];

  for (const transaction of transactions) {
    await prisma.transaction.upsert({
      where: { id: transaction.id },
      update: {
        description: transaction.description,
        amount: transaction.amount,
        date: transaction.date,
        type: transaction.type,
        categoryId: transaction.categoryId,
        userId: user.id,
      },
      create: {
        ...transaction,
        userId: user.id,
      },
    });
  }

  console.log('Seed executado com sucesso!');
  console.log(`Usuário: ${DEMO_EMAIL}`);
  console.log(`Senha: ${DEMO_PASSWORD}`);
  console.log(`${categories.length} categorias criadas/atualizadas.`);
  console.log(`${transactions.length} transações criadas/atualizadas.`);
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao executar o seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
