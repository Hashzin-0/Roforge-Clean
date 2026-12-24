# Morph targets

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Marco Hutter (javagl) e colaboradores da Khronos. Licença do texto selecionado: CC-BY-4.0, conforme [aviso original](https://github.com/KhronosGroup/glTF-Tutorials/blob/81ea5b235575e4cbc75e95088cc07a5bcbc77176/LICENSES/CC-BY-4.0.txt).
- **Versão original e nota:** [fonte fixada](https://github.com/KhronosGroup/glTF-Tutorials/blob/81ea5b235575e4cbc75e95088cc07a5bcbc77176/gltfTutorial/gltfTutorial_018_MorphTargets.md).
- **Alterações desta edição:** navegação adaptada e ilustrações/arquivos externos omitidos. O texto documenta glTF 2.0; o suporte efetivo do Roblox depende da edição do Studio.
- **Termos da licença:** [texto legal](https://creativecommons.org/licenses/by/4.0/legalcode).

[[00 Start Here/Home|Voltar ao índice]]

The example in the previous section contains a mesh that consists of a single triangle with two morph targets:

```javascript
{
  "meshes":[
    {
      "primitives":[
        {
          "attributes":{
            "POSITION":1
          },
          "targets":[
            {
              "POSITION":2
            },
            {
              "POSITION":3
            }
          ],
          "indices":0
        }
      ],
      "weights":[
        0.5,
        0.5
      ]
    }
  ],
```


The actual base geometry of the mesh, namely the triangle geometry, is defined by the `mesh.primitive` attribute called `"POSITION"`. The morph targets of the `mesh.primitive` are dictionaries that map the attribute name `"POSITION"` to `accessor` objects that contain the *displacements* for each vertex. Image 18a shows the initial triangle geometry in black, and the displacement for the first morph target in red, and the displacement for the second morph target in green.

<p align="center">
<br>
<a name="simpleMorphInitial-png"></a>Image 18a: The initial triangle and morph target displacements.
</p>

The `weights` of the mesh determine how these morph target displacements are added to the initial geometry in order to obtain the current state of the geometry. The pseudocode for computing the rendered vertex positions for a mesh `primitive` is as follows:
```text
renderedPrimitive.POSITION = primitive.POSITION + 
  weights[0] * primitive.targets[0].POSITION +
  weights[1] * primitive.targets[1].POSITION;
```

This means that the current state of the mesh primitive is computed by taking the initial mesh primitive geometry and adding a linear combination of the morph target displacements, where the `weights` are the factors for the linear combination.

The asset additionally contains an `animation` that affects the weights for the morph targets. The following table shows the key frames of the animated weights:

| Time | Weights   |
|:----:|:---------:|
|  0.0 | 0.0, 0.0  |
|  1.0 | 0.0, 1.0  |
|  2.0 | 1.0, 1.0  |
|  3.0 | 1.0, 0.0  |
|  4.0 | 0.0, 0.0  |


Throughout the animation, the weights are interpolated linearly, and applied to the morph target displacements. At each point, the rendered state of the mesh primitive is updated accordingly. The following is an example of the state that is computed at 1.25 seconds. The weights that are provided by the animation sampler for this animation time are (0.25, 1.0), and they are used for computing the linear combination of the morph target displacements.

<p align="center">
<br>
<a name="simpleMorphIntermediate-png"></a>Image 18b: An intermediate state of the morph target animation.
</p>
