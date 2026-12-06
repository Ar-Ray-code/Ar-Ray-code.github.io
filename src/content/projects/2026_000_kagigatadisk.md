---
title: "KagigataDisk"
description: "あなたのアイデアを開放する鍵型ガジェット - スイッチサイエンスで販売中"
date: "2026-10-28"
tags: ["電子工作", "物販", "OSS"]
image: "./assets/project-a/kagigatadisk_slot.jpg"
---


KagigataDisk は、USB と SPI の 2 つのインタフェースに機能を絞った小型マイコンボードです。

MCU に RP2354A を使用しており、M5Stack などのマイコンボードのカードスロットに挿し込むことで、SPI の拡張口として利用できます。ホストマイコンからは専用プロトコルでファイルの読み書きができ、同じファイルを PC から USB ドライブとして閲覧・編集できます。

デバイス側・ホスト側のソフトウェアは OSS（Apache License 2.0）として公開しており、挙動を自由にカスタマイズできます。

**販売ページ**: [スイッチサイエンス](https://ssci.to/11497)

**GitHub**: [Ar-Ray-code/KagigataDisk](https://github.com/Ar-Ray-code/KagigataDisk)

## 特徴

### 1. 小型で特徴的なデザイン

USB と SPI の 2 点に機能を絞った、とても小さいマイコンボードです。

![KagigataDisk のサイズ感](./assets/project-a/kagigatadisk_size.png)

### 2. 新たなインタフェース拡張の形

マイコンボード（M5Stack Core2 など）の拡張ストレージ用スロットを、SPI の拡張口として使います。

![カードスロットに挿した KagigataDisk](./assets/project-a/kagigatadisk_slot.jpg)

### 3. 挙動を自由にカスタマイズできる OSS

ホスト側・デバイス（KagigataDisk）側のソフトウェアを OSS として提供しており、KagigataDisk 自体の挙動をカスタマイズできます。

## サンプル

M5Stack Core2 のファイルビューア。同じファイルを PC から USB ドライブとして読み書きする。

![M5Stack Core2 と KagigataDisk](./assets/project-a/m5core2_kagigatadisk.png)

FIDO2（CTAP 2.0）USB セキュリティキー。USB のみで動作し、カード端子をタッチセンサーとして使う。

![](https://raw.githubusercontent.com/Ar-Ray-code/KagigataDisk/refs/heads/main/media/20261031204745.png)

## ピン配置

![表面](./assets/project-a/kagigatadisk_front.png)

![裏面](./assets/project-a/kagigatadisk_back.png)

| GPIO # | 機能 |
| --- | --- |
| 0 | SPI CS |
| 1 | SPI MOSI（ホスト → KagigataDisk） |
| 2 | SPI SCK |
| 7 | SPI MISO（KagigataDisk → ホスト） |
| 8 | H3 |
| 9 | H4 |
| 12 | LED3 |
| 14 | LED2 |
| 19 | LED1 |

## 注意事項

- このデバイスは専用の SPI プロトコルでファイルを読み書きするファームウェアです。対応するソフトウェア（emu_storage など）を入れたホストからのみ使えます。
- 貴重なデータの保存先として使用しないでください。
- 端子が他デバイスと接続される際、静電気や端子の汚れ・水気によって本デバイスや接続先デバイスが損傷するおそれがあります。端子に汚れ・水気がないか確認し、付着時は乾いた布で軽く拭いてください。静電気にも十分ご注意ください。
- 小型のため誤飲のおそれがあります。小さなお子様の手の届かないところで保管してください。
