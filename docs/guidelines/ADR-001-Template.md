
# ADR-000: Título Curto da Decisão Arquitetural

**Status:** [Proposto | Aceito | Depreciado | Substituído]
**Data:** YYYY-MM-DD
**Autores:** [Nomes]

## Contexto
Descreva o problema ou a motivação em no máximo 3 frases. O que estamos tentando resolver?
Ex: "Precisamos de uma forma de reduzir a latência na consulta de taxas de câmbio que são acessadas milhares de vezes por minuto."

## Decisão
Descreva a solução escolhida de forma técnica e direta.
Ex: "Utilizaremos Redis (via Upstash) como camada de cache com TTL de 1 hora para taxas de câmbio."

## Alternativas Consideradas
Liste brevemente o que foi descartado.
*   Alternativa A (Motivo da rejeição)
*   Alternativa B (Motivo da rejeição)

## Consequências
**Positivas:**
*   Redução de carga no banco principal.
*   Resposta < 50ms para o cliente.

**Negativas/Riscos:**
*   Custo adicional de infraestrutura.
*   Complexidade de invalidação de cache.

---
*Regra de Ouro: Mantenha este documento com menos de 150 linhas. Se precisar de mais, a decisão provavelmente é complexa demais e deve ser quebrada.*
