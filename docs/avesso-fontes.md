# O avesso da placa: de onde vêm os números

O nível avançado usa um motor próprio (`js/avesso/`): um interpretador de um subconjunto do C++ do Arduino, uma placa com tempo simulado e um resolvedor de circuitos. Os limites abaixo estão no código e nos textos das missões.

| Número | Valor usado | Fonte |
| --- | --- | --- |
| Pino do ATmega328P | 40 mA de máximo absoluto; 20 mA é a condição de ensaio da folha | Microchip, ATmega328P datasheet, Electrical Characteristics |
| Tensão num pino do ATmega328P | até VCC + 0,5 V | mesma folha, Absolute Maximum Ratings |
| EEPROM do ATmega328P | 100.000 ciclos por endereço, cerca de 3,3 ms por gravação | mesma folha |
| Pino do ESP32 | 3,6 V no máximo, nível alto a partir de 0,75 × VDD, 40 mA de fonte e 28 mA de dreno | Espressif, ESP32 datasheet |
| GPIO 34 a 39 | só entrada, sem pull-up nem pull-down interno | Espressif, ESP32 datasheet e ESP-IDF GPIO |
| ADC2 com o Wi-Fi ligado | não lê | Espressif, ESP-IDF ADC |
| Sono profundo do ESP32 | 10 µA (chip, sem ULP) | Espressif, ESP32 datasheet |
| Rádio do ESP32 | até 240 mA na transmissão, cerca de 100 mA na recepção | Espressif, ESP32 datasheet |
| Memória no sono profundo | só a memória RTC guarda valores; o programa recomeça do setup | Espressif, ESP-IDF Sleep Modes |
| HC-SR04 | gatilho de 10 µs, 8 pulsos de 40 kHz, 2 a 400 cm, ciclo de 60 ms ou mais, 5 V | folha do módulo HC-SR04 |
| TMP102 | endereço 0x48 (ADD0 no GND), 12 bits em complemento de dois, 0,0625 °C por passo, −25 °C = 0xE70, 1,4 a 3,6 V | Texas Instruments, TMP102 datasheet |
| Pull-up de I2C | mínimo (VCC − 0,4) ÷ 3 mA; máximo t_subida ÷ (0,8473 × C); 1000 ns a 100 kHz, 300 ns a 400 kHz; 400 pF no barramento | Texas Instruments, SLVA689 |
| MQTT | testamento, mensagem retida e QoS | OASIS, MQTT 3.1.1 |
| Biblioteca MQTT | `setWill` antes de `connect`, `publish(tópico, carga, retida, qos)`, sem publicar com QoS > 0 dentro do retorno de mensagem | 256dpi/arduino-mqtt |
| Atualização OTA com volta | partição marcada como válida só depois da autoconferência | Espressif, ESP-IDF OTA |
| Conversor do ESP32 | faixa recomendada de 150 a 2450 mV com a atenuação máxima; acima disso a leitura perde precisão e satura perto de 3,1 V (o simulador para em 3150 mV) | Espressif, ESP-IDF v4.4 ADC |
| BC337 | 45 V, 800 mA, 625 mW, ganho de 100 a 630 | folha BC337 (onsemi/Diotec) |
| 1N4007 | 1 A de média, 1000 V | onsemi, 1N4001-D |
| IRLZ44N | 55 V; 22 mΩ a 10 V, 25 mΩ a 5 V, 35 mΩ a 4 V na porta; sem garantia a 3,3 V | International Rectifier, IRLZ44N |
| AO3400A | 48 mΩ no máximo com 2,5 V na porta | Alpha & Omega, AO3400A |
| TP4056 | 4,2 V (±1,5%), até 1 A, recuperação lenta abaixo de 2,9 V | NanJing Top Power, TP4056 |
| Biblioteca Servo | no Uno, tira o PWM dos pinos 9 e 10 | Arduino, referência da biblioteca Servo |
| Tempo de amarelo | reação de 1 s e freada de 2,8 m/s²; mínimos de 3 s até 40 km/h, 4 s em 50 e 60, 5 s em 70 | CET-SP, Nota Técnica 212; tabela do Manual Brasileiro de Sinalização de Trânsito, volume V, lida em reportagem do Vrum (2024) |
| Fim da travessia no Brasil | vermelho do pedestre piscando; caminhada a 1,2 m/s | Manual Brasileiro de Sinalização de Trânsito, volume V; CET-SP, Nota Técnica 285 |
| Boeing 787 | contador dos geradores estoura após 248 dias ligado; desligar a cada 120 dias, no máximo | FAA, AD 2015-09-07. Os 32 bits com sinal são dedução: 2³¹ centésimos de segundo dão 248,55 dias |

Total do ATmega328P: a folha impressa traz 200 mA entre VCC e GND. O curso avançado não usa esse número em nenhum exercício.

## O que o simulador simplifica

- **C++**: há `struct`, `enum`, vetores, `static`, `const`, `volatile`, referência em parâmetro, `String` e `snprintf`. Ponteiros, classes, modelos e funções anônimas ficam de fora, e o aluno recebe um aviso claro.
- **Inteiros**: no Uno, `int` tem 16 bits e dá a volta de verdade; no ESP32, 32 bits. `float` tem precisão simples nos dois.
- **Tempo**: cada operação custa um tempo aproximado. Serve para milissegundos e para comparar abordagens, sem contar ciclos de máquina.
- **Peças**: transistor, MOSFET, diodo e LED seguem modelos simples, com valores típicos de folha. O corretor deixa margem, para nenhuma resposta depender do terceiro algarismo.
- **Motor e relé**: são resistência mais indutância. Não há rotor nem contato soldando.
- **Ruptura**: sem diodo, o pico da bobina para na tensão em que o transistor cede (cerca de 56 V no BC337 e 61 V no IRLZ44N, valores típicos supostos, pouco acima do mínimo da folha).
- **Rede**: Wi-Fi e broker são simulados dentro da página. Nada sai do navegador.
