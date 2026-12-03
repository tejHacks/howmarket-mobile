import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';

import { Body, Button, Field, Label, Pill, Row, Screen } from '@/components/ui';
import { DAILY_REPORT_LIMIT } from '@/lib/consensus';
import { naira } from '@/data/seed';
import { useHowMarket } from '@/data/store';
import { usePalette } from '@/theme';

/** Report a price you saw today. */
export default function AddPrice() {
  const c = usePalette();
  const params = useLocalSearchParams<{ item?: string }>();
  const hm = useHowMarket();
  const [chosenItem, setItemId] = useState(params.item);
  const [chosenMarket, setMarketId] = useState<string>();
  // Defaults are derived, not frozen at first render, so they still appear if the area loads after this screen opens.
  const itemId = chosenItem ?? hm.items[0]?.id;
  const marketId = chosenMarket ?? hm.areaMarkets[0]?.id;
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const value = Number(price.replace(/[^\d]/g, ''));
  const item = hm.items.find((i) => i.id === itemId);
  const current = itemId && marketId ? hm.priceFor(itemId, marketId) : null;
  // Gentle sanity check before submitting — not a block, just a nudge.
  const farOff = current && value > 0 && (value > current.price * 2 || value < current.price / 2);

  const send = async () => {
    if (!itemId || !marketId) return;
    setMessage(null);
    const res = await hm.addReport(itemId, marketId, value);
    if (res === 'limit') return setMessage(`You've reached today's limit of ${DAILY_REPORT_LIMIT} reports. Thank you!`);
    if (res === 'ok') router.back();
  };

  // The hint under the field is easy to miss with the keyboard up, so a far-off price asks once more.
  const submit = () => {
    if (!farOff || !current) return void send();
    Alert.alert(
      'Double-check this price',
      `${naira(value)} for ${item?.unit ?? 'this item'}? Others reported about ${naira(current.price)} here.`,
      [
        { text: 'Change it', style: 'cancel' },
        { text: 'Submit anyway', onPress: () => void send() },
      ],
    );
  };

  return (
    <Screen>
      <Label>What did you buy or see?</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {hm.items.map((i) => (
          <Pill key={i.id} active={itemId === i.id} onPress={() => setItemId(i.id)}>
            {i.emoji} {i.name}
          </Pill>
        ))}
      </Row>
      <Label>Where?</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {hm.areaMarkets.map((m) => (
          <Pill key={m.id} active={marketId === m.id} onPress={() => setMarketId(m.id)}>
            {m.name}
          </Pill>
        ))}
      </Row>
      <Field label={`Price for ${item?.unit ?? 'item'} (₦)`} value={price} onChangeText={setPrice} keyboardType="number-pad" placeholder="e.g. 2500" />
      {current ? <Body muted>Others reported about {naira(current.price)} here.</Body> : null}
      {farOff ? <Text style={{ color: '#B45309' }}>That&apos;s very different from what others saw — please double-check the amount and unit.</Text> : null}
      <Button title="Submit price" disabled={!(value > 0) || !itemId || !marketId} onPress={submit} />
      {message || hm.error ? <Text style={{ color: c.danger }}>{message ?? hm.error}</Text> : null}
      <Body muted style={{ fontSize: 13 }}>Prices are checked against other reports. Accurate reports raise your trust score.</Body>
    </Screen>
  );
}
