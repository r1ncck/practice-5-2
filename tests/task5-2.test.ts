import { afterEach, describe, expect, it, vi } from 'vitest';
import { initApp } from '../src/loading';
import type { AsyncState, BookSource } from '../src/loading';
import type { Book } from '../src/task1-types';
import { createTemporaryMessage } from '../src/temporary-message';

const book: Book = { id: 'b-1', title: 'Дюна', authors: ['Фрэнк Герберт'] };

describe('Асинхронная загрузка', () => {
  // Образец: проверка результата и взаимодействия с зависимостью.
  it('при успешной загрузке обращается к источнику один раз', async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: vi.fn(async () => [book]) };

    await initApp(source, state => states.push(state));

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });

  it('После ошибки загружает книгу при повторном запуске', async () => {
    const states: AsyncState<Book[]>[] = [];
    const load = vi.fn<() => Promise<Book[]>>()
      .mockRejectedValueOnce(new Error('Источник недоступен'))
      .mockResolvedValueOnce([book]);
    const source: BookSource = { load };

    await expect(initApp(source, state => states.push(state)))
      .resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
    ]);

    await initApp(source, state => states.push(state));

    expect(load).toHaveBeenCalledTimes(2);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });
});

describe('Временное сообщение', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Образец: синхронный обработчик таймера, виртуальное время.
  it('показывает сообщение сразу и очищает его через заданный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  // Задание 2: добавьте собственные тесты, руководствуясь контрактом README.
  // Не меняйте тесты-образцы. Сначала запускайте свои тесты на исходном модуле.

  it('очищает сообщение рвно по истечении интервала', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(800, text => texts.push(text));

    message.show(new Error('Ошибка добавления'));

    vi.advanceTimersByTime(799);
    expect(texts).toEqual(['Ошибка добавления']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Ошибка добавления', '']);
  });

  it ('дает новому сообщению полный интервал показа', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Первая ошибка'));
    vi.advanceTimersByTime(400);
    message.show(new Error('Вторая ошибка'));
    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(600);
    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(399);
    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Первая ошибка', 'Вторая ошибка', '']);
  });

  it ('публикует стандартный текст для неизвестной ошибки', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(500, text => texts.push(text));

    message.show('Ошибка пришла строкой');

    expect(texts).toEqual(['Неизвестная ошибка']);
  });

  it ('очищает сообщение вручную и останавливает таймер', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(600, text => texts.push(text));

    message.show(new Error('Ошибка удаления'));
    vi.advanceTimersByTime(200);

    message.clear();
    expect(texts).toEqual(['Ошибка удаления', '']);

    vi.advanceTimersByTime(600);
    expect(texts).toEqual(['Ошибка удаления', '']);
  });
});