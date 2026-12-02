import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { initDatabase } from '../database/database';

export default function RootLayout(){
    const [dbLista, setDbLista] = useState(false);

    // Inicializa SQLite una sola vez antes de renderizar las pantallas
    useEffect(() => {
        const iniciar = async () => {
            try {
                await initDatabase();
                setDbLista(true);
            } catch (error) {
                console.error('Error al iniciar la base de datos:', error);
            }
        };
        iniciar();
    }, []);

    if (!dbLista) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <Stack>
            <Stack.Screen name="(tabs)" options={{headerShown:false}}/>
            <Stack.Screen name="detalle"
            options={{title:"Detalle del Usuario" }}/>
            <Stack.Screen name="actualiza"
            options= {{title:"actualizar usuario"}}/>
        </Stack>
    )
    
    
}