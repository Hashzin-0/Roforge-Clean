# Desempenho e otimização Roblox

Meça antes de otimizar. Defina orçamentos de frame, memória, rede e instâncias conforme os dispositivos alvo.

- Use MicroProfiler, Developer Console e estatísticas do Studio para localizar gargalos reais.
- Evite loops por frame para tarefas que podem reagir a eventos; limite frequência de atualizações e consultas espaciais.
- Não replique efeitos cosméticos desnecessários pelo servidor; mantenha decisões de gameplay autoritativas.
- Considere StreamingEnabled para mundos extensos e trate instâncias ainda não replicadas ou removidas por streaming.
- Reduza partículas, luzes, transparências sobrepostas e geometria quando medições justificarem. Reutilize recursos sem manter objetos inutilizados indefinidamente.
- Desconecte eventos e cancele tarefas ao destruir objetos. Verifique crescimento de memória após ciclos de respawn e abertura de painéis.
- Teste em dispositivos modestos e sessões multiplayer; compare métricas antes e depois sem sacrificar comportamento.

Referências: https://create.roblox.com/docs/performance-optimization e https://create.roblox.com/docs/studio/microprofiler
