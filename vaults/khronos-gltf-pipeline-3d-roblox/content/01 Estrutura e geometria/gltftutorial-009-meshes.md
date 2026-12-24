# Meshes

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Marco Hutter (javagl) e colaboradores da Khronos. Licença do texto selecionado: CC-BY-4.0, conforme [aviso original](https://github.com/KhronosGroup/glTF-Tutorials/blob/81ea5b235575e4cbc75e95088cc07a5bcbc77176/LICENSES/CC-BY-4.0.txt).
- **Versão original e nota:** [fonte fixada](https://github.com/KhronosGroup/glTF-Tutorials/blob/81ea5b235575e4cbc75e95088cc07a5bcbc77176/gltfTutorial/gltfTutorial_009_Meshes.md).
- **Alterações desta edição:** navegação adaptada e ilustrações/arquivos externos omitidos. O texto documenta glTF 2.0; o suporte efetivo do Roblox depende da edição do Studio.
- **Termos da licença:** [texto legal](https://creativecommons.org/licenses/by/4.0/legalcode).

[[00 Start Here/Home|Voltar ao índice]]

The Simple Meshes *(referência não incluída)* example from the previous section showed a basic example of a [`mesh`](https://www.khronos.org/registry/glTF/specs/2.0/glTF-2.0.html#reference-mesh) with a [`mesh.primitive`](https://www.khronos.org/registry/glTF/specs/2.0/glTF-2.0.html#reference-mesh-primitive) object that contained several attributes. This section will explain the meaning and usage of mesh primitives, how meshes may be attached to nodes of the scene graph, and how they can be rendered with different materials.


## Mesh primitives

Each `mesh` contains an array of `mesh.primitive` objects. These mesh primitive objects are smaller parts or building blocks of a larger object. A mesh primitive summarizes all information about how the respective part of the object will be rendered.


### Mesh primitive attributes

A mesh primitive defines the geometry data of the object using its `attributes` dictionary. This geometry data is given by references to `accessor` objects that contain the data of vertex attributes. The details of the `accessor` concept are explained in the [[01 Estrutura e geometria/gltftutorial-005-buffersbufferviewsaccessors|Buffers, BufferViews, and Accessors]] section.

In the given example, there are two entries in the `attributes` dictionary. The entries refer to the `positionsAccessor` and the `normalsAccessor`:

```javascript
"meshes" : [
  {
    "primitives" : [ {
      "attributes" : {
        "POSITION" : 1,
        "NORMAL" : 2
      },
      "indices" : 0
    } ]
  }
],
```

Together, the elements of these accessors define the attributes that belong to the individual vertices, as shown in Image 9a.

<p align="center">
<br>
<a name="meshPrimitiveAttributes-png"></a>Image 9a: Mesh primitive accessors containing the data of vertices.
</p>


### Indexed and non-indexed geometry

The geometry data of a `mesh.primitive` may be either *indexed* geometry or geometry without indices. In the given example, the `mesh.primitive` contains *indexed* geometry. This is indicated by the `indices` property, which refers to the accessor with index 0, defining the data for the indices. For non-indexed geometry, this property is omitted.


### Mesh primitive mode  

By default, the geometry data is assumed to describe a triangle mesh. For the case of *indexed* geometry, this means that three consecutive elements of the `indices` accessor are assumed to contain the indices of a single triangle. For non-indexed geometry, three elements of the vertex attribute accessors are assumed to contain the attributes of the three vertices of a triangle.

Other rendering modes are possible: the geometry data may also describe individual points, lines, or triangle strips. This is indicated by the `mode` that may be stored in the mesh primitive. Its value is a constant that indicates how the geometry data has to be interpreted. The mode may, for example, be `0` when the geometry consists of points, or `4` when it consists of triangles. These constants correspond to the GL constants `POINTS` or `TRIANGLES`, respectively. See the [`primitive.mode` specification](https://www.khronos.org/registry/glTF/specs/2.0/glTF-2.0.html#_mesh_primitive_mode) for a list of available modes.

### Mesh primitive material

The mesh primitive may also refer to the `material` that should be used for rendering, using the index of this material. In the given example, no `material` is defined, causing the objects to be rendered with a default material that just defines the objects to have a uniform 50% gray color. A detailed explanation of materials and the related concepts will be given in the [[02 Materiais e texturas/gltftutorial-010-materials|Materials]] section.


## Meshes attached to nodes

In the example from the Simple Meshes *(referência não incluída)* section, there is a single `scene`, which contains two nodes, and both nodes refer to the same `mesh` instance, which has the index 0:

```javascript
"scenes" : [
  {
    "nodes" : [ 0, 1]
  }
],
"nodes" : [
  {
    "mesh" : 0
  },
  {
    "mesh" : 0,
    "translation" : [ 1.0, 0.0, 0.0 ]
  }
],

"meshes" : [
  { ... } 
],
```

The second node has a `translation` property. As shown in the [[01 Estrutura e geometria/gltftutorial-004-scenesnodes|Scenes and Nodes]] section, this will be used to compute the local transform matrix of this node. In this case, the matrix will cause a translation of 1.0 along the x-axis. The product of all local transforms of the nodes will yield the [[01 Estrutura e geometria/gltftutorial-004-scenesnodes|global transform]]. And all elements that are attached to the nodes will be rendered with this global transform.

So in this example, the mesh will be rendered twice because it is attached to two nodes: once with the global transform of the first node, which is the identity transform, and once with the global transform of the second node, which is a translation of 1.0 along the x-axis.
