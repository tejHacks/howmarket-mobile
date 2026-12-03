import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { resetStoredStateCache } from '@/lib/storage';

const APP = './src/app';

beforeEach(async () => {
  await AsyncStorage.clear();
  resetStoredStateCache();
});

it('sends new users to sign in, then shows prices for their area (demo mode)', async () => {
  await renderRouter(APP, { initialUrl: '/' });
  await fireEvent.press(await screen.findByText('Try the demo'));
  const name = await screen.findByPlaceholderText('e.g. Tejumade');
  await fireEvent.changeText(name, 'Tolu');
  await fireEvent.press(screen.getByText('Continue'));
  expect(await screen.findByPlaceholderText('Search rice, garri, tomatoes…')).toBeOnTheScreen();
  expect(await screen.findByText('Rice')).toBeOnTheScreen();
  expect(JSON.parse((await AsyncStorage.getItem('profile'))!).name).toBe('Tolu');
});

it('search filters the price list', async () => {
  await AsyncStorage.setItem('profile', JSON.stringify({ id: 'me', name: 'Tolu', area: 'Ibadan', trust: 1 }));
  await renderRouter(APP, { initialUrl: '/' });
  await screen.findByText('Rice');
  await fireEvent.changeText(screen.getByPlaceholderText('Search rice, garri, tomatoes…'), 'garri');
  expect(screen.queryByText('Rice')).toBeNull();
  expect(screen.getByText('Garri (white)')).toBeOnTheScreen();
});

it('asks before submitting a price far from what others reported', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await AsyncStorage.setItem('profile', JSON.stringify({ id: 'me', name: 'Tolu', area: 'Ibadan', trust: 1 }));
  await renderRouter(APP, { initialUrl: '/add?item=rice-50kg' });
  await fireEvent.changeText(await screen.findByPlaceholderText('e.g. 2500'), '900000');
  expect(await screen.findByText(/very different from what others saw/)).toBeOnTheScreen();
  await fireEvent.press(screen.getAllByText('Submit price').at(-1)!);

  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][0]).toBe('Double-check this price');
  // Nothing is sent until the reporter confirms.
  expect(screen.getByPlaceholderText('e.g. 2500')).toBeOnTheScreen();

  // A normal price goes straight through.
  alert.mockClear();
  await fireEvent.changeText(screen.getByPlaceholderText('e.g. 2500'), '82000');
  await fireEvent.press(screen.getAllByText('Submit price').at(-1)!);
  expect(alert).not.toHaveBeenCalled();
  alert.mockRestore();
});
