import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';

import { CategoriesService } from './categories.service';
import { PrismaService } from '../prisma/prisma.service';

describe('CategoriesService', () => {
  let service: CategoriesService;

  let prismaService: {
    category: {
      create: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      updateMany: jest.Mock;
      deleteMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      category: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        updateMany: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe('create', () => {
    it('should create a category associated with the user', async () => {
      const userId = 'user-123';

      const categoryData = {
        name: 'Alimentação',
        description: 'Despesas com alimentação',
      };

      const createdCategory = {
        id: 'category-123',
        ...categoryData,
        userId,
      };

      prismaService.category.create.mockResolvedValue(createdCategory);

      const result = await service.create(userId, categoryData);

      expect(prismaService.category.create).toHaveBeenCalledWith({
        data: {
          name: categoryData.name,
          description: categoryData.description,
          userId,
        },
      });

      expect(result).toEqual(createdCategory);
    });
  });

  describe('findAll', () => {
    it('should return only categories belonging to the user', async () => {
      const userId = 'user-123';

      const categories = [
        {
          id: 'category-123',
          name: 'Alimentação',
          description: 'Despesas com alimentação',
          userId,
        },
      ];

      prismaService.category.findMany.mockResolvedValue(categories);

      const result = await service.findAll(userId);

      expect(prismaService.category.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { name: 'asc' },
      });

      expect(result).toEqual(categories);
    });
  });

  describe('findOne', () => {
    it('should return a category belonging to the user', async () => {
      const userId = 'user-123';
      const categoryId = 'category-123';

      const category = {
        id: categoryId,
        name: 'Alimentação',
        description: 'Despesas com alimentação',
        userId,
      };

      prismaService.category.findFirst.mockResolvedValue(category);

      const result = await service.findOne(userId, categoryId);

      expect(prismaService.category.findFirst).toHaveBeenCalledWith({
        where: {
          id: categoryId,
          userId,
        },
      });

      expect(result).toEqual(category);
    });

    it('should throw NotFoundException when category does not belong to the user', async () => {
      prismaService.category.findFirst.mockResolvedValue(null);

      await expect(service.findOne('user-123', 'category-456')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a category belonging to the user', async () => {
      const userId = 'user-123';
      const categoryId = 'category-123';

      const updateData = {
        name: 'Alimentação atualizada',
      };

      const updatedCategory = {
        id: categoryId,
        name: updateData.name,
        description: 'Despesas com alimentação',
        userId,
      };

      prismaService.category.updateMany.mockResolvedValue({ count: 1 });
      prismaService.category.findFirst.mockResolvedValue(updatedCategory);

      const result = await service.update(userId, categoryId, updateData);

      expect(prismaService.category.updateMany).toHaveBeenCalledWith({
        where: {
          id: categoryId,
          userId,
        },
        data: updateData,
      });

      expect(result).toEqual(updatedCategory);
    });

    it('should throw NotFoundException when category cannot be updated', async () => {
      prismaService.category.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.update('user-123', 'category-456', {
          name: 'Nova categoria',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prismaService.category.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a category belonging to the user', async () => {
      const userId = 'user-123';
      const categoryId = 'category-123';

      prismaService.category.deleteMany.mockResolvedValue({ count: 1 });

      await expect(service.remove(userId, categoryId)).resolves.toBeUndefined();

      expect(prismaService.category.deleteMany).toHaveBeenCalledWith({
        where: {
          id: categoryId,
          userId,
        },
      });
    });

    it('should throw NotFoundException when category cannot be removed', async () => {
      prismaService.category.deleteMany.mockResolvedValue({ count: 0 });

      await expect(service.remove('user-123', 'category-456')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
