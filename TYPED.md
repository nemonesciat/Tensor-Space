# Typed sheets

[Launch the round trip](https://nemonesciat.github.io/Tensor-Space/#typed). Open **Inspector** and select M, then back. Double-click either input to edit its components. Try making all four metric entries equal. The inverse is undefined and the editor will explain why.

```text
g = typedSheet(V*(x,y)+ V*(x,y)+; 1; i:2,j:2; 1; 1,1=2; 2,2=3)
A = typedSheet(V*(x,y)+ V*(x,y)+; Pa; i:2,j:2; 1; 1,1=4; 2,2=2)
M = raiseSlot(A,g,1)
back = lowerSlot(M,g,1)
residual = subtractSheets(back,A)
```

Each slot declares its frame, ordered coordinates, orientation and variance. An asterisk marks a dual. The next field is a unit label. Use 1 for dimensionless data. Units are labels checked for equality, with no conversion. Change slot declarations in Source. Addition and subtraction require compatible declarations. Trace across two slots requires matching spaces and opposite variances and must leave at least two axes. The TensorScript geometry evaluator also handles scalar traces.

The [TensorScript geometry kernel](https://github.com/nemonesciat/TensorScript/blob/main/docs/GEOMETRY.md) performs raising and lowering. Legacy sheets keep their original behavior. Spectrum and Dissect use Euclidean component coordinates, independent of your metric. Entry and plane extraction return raw numerical data. Keep the original typed sheet when using those tools.
