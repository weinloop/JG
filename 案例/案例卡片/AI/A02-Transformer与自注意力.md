# A02 · Transformer 与自注意力

> 考点 · AI

**导航：** [← A01](./A01-学习模式选型) · [→](./A03-LLM与推理选型)

## 真题式提问

1. Transformer 相对 RNN 的两项核心优势（机制层面）？  
2. 自注意力在做什么？为何需要位置编码？  
3. Encoder-only / Decoder-only / Encoder-Decoder 各偏哪类任务？当前主流大模型多为哪支？

## 参考答案

<details>
<summary>参考答案</summary>

1. 自注意力建全局依赖；可并行计算，缓解顺序依赖与长序列梯度问题。  
2. 计算序列各位置关联权重并融合信息；模型本身无顺序，需位置编码注入次序。  
3. 理解类（BERT）/ 生成类（GPT）/ 序列到序列（T5）；主流多为 Decoder-only。

</details>

## 速记钩子

- Transformer 核心=自注意力+并行+长依赖。

## 延伸

- [AI 专题·模块三](/案例/AI专题/3.技术知识点体系)
- [本组套题](./套题-AI)
