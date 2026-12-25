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

## O que o simulador simplifica

- **C++**: há `struct`, `enum`, vetores, `static`, `const`, `volatile`, referência em parâmetro, `String` e `snprintf`. Ponteiros, classes, modelos e funções anônimas ficam de fora, e o aluno recebe um aviso claro.
- **Inteiros**: no Uno, `int` tem 16 bits e dá a volta de verdade; no ESP32, 32 bits. `float` tem precisão simples nos dois.
- **Tempo**: cada operação custa um tempo aproximado. Serve para milissegundos e para comparar abordagens, sem contar ciclos de máquina.
- **Peças**: transistor, MOSFET, diodo e LED seguem modelos simples, com valores típicos de folha. O corretor deixa margem, para nenhuma resposta depender do terceiro algarismo.
- **Motor e relé**: são resistência mais indutância. Não há rotor nem contato soldando.
- **Rede**: Wi-Fi e broker são simulados dentro da página. Nada sai do navegador.
