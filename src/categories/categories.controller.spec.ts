import { Test, TestingModule } from '@nestjs/testing';

import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;

  let categoriesService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  const userId = 'user-123';
  const categoryId = 'category-123';

  const request = {
    user: {
      userId,
      email: 'teste@email.com',
    },
  } as never;

  beforeEach(async () => {
    categoriesService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: categoriesService,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('should create a category using the authenticated user ID', async () => {
    const dto = {
      name: 'Alimentação',
      description: 'Despesas com alimentação',
    };

    const expectedResult = {
      id: categoryId,
      ...dto,
      userId,
    };

    categoriesService.create.mockResolvedValue(expectedResult);

    const result = await controller.create(request, dto);

    expect(categoriesService.create).toHaveBeenCalledWith(userId, dto);
    expect(result).toEqual(expectedResult);
  });

  it('should list categories belonging to the authenticated user', async () => {
    const expectedResult = [
      {
        id: categoryId,
        name: 'Alimentação',
        description: 'Despesas com alimentação',
        userId,
      },
    ];

    categoriesService.findAll.mockResolvedValue(expectedResult);

    const result = await controller.findAll(request);

    expect(categoriesService.findAll).toHaveBeenCalledWith(userId);
    expect(result).toEqual(expectedResult);
  });

  it('should find a category using its ID and authenticated user ID', async () => {
    const expectedResult = {
      id: categoryId,
      name: 'Alimentação',
      description: 'Despesas com alimentação',
      userId,
    };

    categoriesService.findOne.mockResolvedValue(expectedResult);

    const result = await controller.findOne(request, categoryId);

    expect(categoriesService.findOne).toHaveBeenCalledWith(userId, categoryId);
    expect(result).toEqual(expectedResult);
  });

  it('should update a category using its ID and authenticated user ID', async () => {
    const dto = {
      name: 'Alimentação atualizada',
    };

    const expectedResult = {
      id: categoryId,
      name: dto.name,
      description: 'Despesas com alimentação',
      userId,
    };

    categoriesService.update.mockResolvedValue(expectedResult);

    const result = await controller.update(request, categoryId, dto);

    expect(categoriesService.update).toHaveBeenCalledWith(
      userId,
      categoryId,
      dto,
    );
    expect(result).toEqual(expectedResult);
  });

  it('should remove a category using its ID and authenticated user ID', async () => {
    categoriesService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove(request, categoryId),
    ).resolves.toBeUndefined();

    expect(categoriesService.remove).toHaveBeenCalledWith(userId, categoryId);
  });
});
