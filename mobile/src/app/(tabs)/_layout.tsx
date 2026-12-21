import { Link, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Collection',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'square.stack.3d.up', android: 'stacks' }}
              tintColor={color}
              size={26}
            />
          ),
          headerRight: () => (
            <Link href="/add-game" asChild>
              <Pressable accessibilityLabel="Add game" className="px-4 active:opacity-50">
                {({ pressed }) => (
                  <SymbolView
                    name={{ ios: 'plus', android: 'add' }}
                    size={24}
                    style={{ opacity: pressed ? 0.5 : 1 }}
                  />
                )}
              </Pressable>
            </Link>
          ),
        }}
      />
      <Tabs.Screen
        name="duel"
        options={{
          title: 'Duel',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'bolt', android: 'bolt' }} tintColor={color} size={26} />
          ),
        }}
      />
      <Tabs.Screen
        name="ranking"
        options={{
          title: 'Ranking',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'list.number', android: 'format_list_numbered' }}
              tintColor={color}
              size={26}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'chart.bar', android: 'bar_chart' }}
              tintColor={color}
              size={26}
            />
          ),
        }}
      />
    </Tabs>
  );
}
