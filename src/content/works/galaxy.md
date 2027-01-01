---
title: 太阳系与银河可视化
summary: Vite + TypeScript + Three.js 的交互式天文可视化：真实贴图、比例尽量真实，从太阳系一路拉远到银河棒旋与银心。
tags: [Three.js, 可视化, 天文]
year: '2026'
featured: true
order: 2
links:
  - label: 在线体验
    url: https://ethanliang21.github.io/Galaxy-test/test.html
  - label: GitHub 仓库
    url: https://github.com/EthanLiang21/Galaxy-test
---

## 问题

天文比例很难靠想象：太阳到底比地球大多少、太阳系在银河里又是什么位置，静态图片讲不清。

## 做法

用 Three.js 做可交互的尺度之旅：行星保留真实贴图样貌、比例尽量正确（太阳做艺术性放大并标注），观测站式 UI，镜头从太阳系收缩为猎户支臂上的一个光点，再到银河棒旋与银心黑洞。

## 结果

在线版已上线，可直接体验从太阳系到银河的尺度之旅；每一轮都按真机反馈调整亮度、比例与手感。
