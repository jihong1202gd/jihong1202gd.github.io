// Retain all authored influences. Read a bone once for each active weight,
// accumulating position and normal in the same order as the source program.
export function patchExtraWeights(material, sets) {
  const attributes = sets
    .map((i) => 'attribute vec4 joints_' + i + '; attribute vec4 weights_' + i + ';')
    .join('\n');
  const select = sets
    .map(
      (i, n) => 'if(akoSet==' + (n + 1) + '){indices=joints_' + i + '; weights=weights_' + i + ';}'
    )
    .join('\n');
  const blend = `
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #ifdef USE_SKINNING
      vec4 skinVertex=bindMatrix*vec4(transformed,1.);
      vec4 skinned=vec4(0.);
      mat4 akoNormal=mat4(0.);
      for(int n=0;n<akoInfluences;++n){
        int akoSet=n>>2;
        int lane=n&3;
        vec4 indices=skinIndex, weights=skinWeight;
        ${select}
        float w=weights[lane];
        if(w==0.)continue;
        mat4 bone=getBoneMatrix(indices[lane]);
        skinned+=bone*skinVertex*w;
        akoNormal+=w*bone;
      }
    #endif
  `;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.akoInfluences = { value: 4 * (1 + sets.length) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <skinning_pars_vertex>',
        '#include <skinning_pars_vertex>\nuniform int akoInfluences;\n' + attributes
      )
      .replace('#include <begin_vertex>', '')
      .replace('#include <morphtarget_vertex>', '')
      .replace('#include <skinbase_vertex>', blend)
      .replace(
        '#include <skinnormal_vertex>',
        `
        #ifdef USE_SKINNING
          mat4 skinMatrix=bindMatrixInverse*akoNormal*bindMatrix;
          objectNormal=(skinMatrix*vec4(objectNormal,0.)).xyz;
          #ifdef USE_TANGENT
            objectTangent=(skinMatrix*vec4(objectTangent,0.)).xyz;
          #endif
        #endif
      `
      )
      .replace(
        '#include <skinning_vertex>',
        `
        #ifdef USE_SKINNING
          transformed=(bindMatrixInverse*skinned).xyz;
        #endif
      `
      );
  };
  material.customProgramCacheKey = () => 'ako-weight-loop:1:' + sets.join(',');
}
