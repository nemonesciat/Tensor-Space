# Curvature through a sphere of separations

[Pure Weyl](https://nemonesciat.github.io/Tensor-Space/#weyl) · [Ricci](https://nemonesciat.github.io/Tensor-Space/#ricci) · [Mixed](https://nemonesciat.github.io/Tensor-Space/#mixed) · [Constant curvature](https://nemonesciat.github.io/Tensor-Space/#constant)

Choose **Start sphere**, then **Play**. Drag any sphere or focus it and use the arrow keys. The camera moves all three views together. The dashed circle shows the projected initial sphere at the current display scale. When the shapes grow large, all panels zoom out together. Follow the volume readout to compare sizes across time.

## Three experiments

1. Start with pure Weyl. The Ricci sphere remains round and unchanged. The other two stretch and flatten together. A vanishing trace of the tidal matrix does not imply constant volume at finite time.
2. Open Mixed and isolate the scalar contribution on the left. Switch to the Ricci part, then to full Riemann. The center and right panels are independent reference calculations from the full tensor. Edit a curvature entry below the spheres to update the experiment.
3. Change the frame with the lower slider. In Euclidean signature the tangent turns in a coordinate plane. In Lorentzian signature the observer undergoes a boost of rapidity η. Orbiting only changes the drawing. Moving the observer changes the contraction. Check the displayed parameter because the range adapts to the tidal spectrum.

## Model and limitations

These are infinitesimal separations in the three-dimensional space perpendicular to a unit tangent $u$ at a point. In an orthonormal frame $E_1,E_2,E_3$ there, put

$$
T_{ij}=R(E_i,u,E_j,u),\qquad J''=-TJ,\quad J(0)=I,\quad J'(0)=0.
$$

The shape is the image of the unit sphere under $J$. Its relative volume is $|\det J|$. In the trace of $T$, the missing fourth term vanishes by antisymmetry, so $\mathrm{tr}(T)=\mathrm{Ric}(u,u)$ in either signature. The Ricci panel uses the full Ricci contribution to Riemann, including the scalar term. The tidal matrices add. Evolution is nonlinear in those matrices.

For fixed $T$, a positive eigenvalue $\lambda$ gives the signed factor $\cos(s\sqrt{\lambda})$, a negative one gives $\cosh(s\sqrt{-\lambda})$, and a zero eigenvalue leaves separation unchanged. A zero factor signals a focus in the fixed model. Compare the exact solution with $I-s^2T/2$ and $I-s^2T/2+s^4T^2/24$. The reported error is the Frobenius norm of the difference from the fixed solution.

The calculation freezes curvature in a parallel frame. A field along the geodesic would be needed to recover curvature derivatives. Camera, observer and playback controls are temporary. Saved curvature data retain their existing format.
