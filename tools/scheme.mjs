import {argbFromHex, hexFromArgb, Hct, SchemeTonalSpot, MaterialDynamicColors as M} from "@material/material-color-utilities";
const keys=["primary","onPrimary","primaryContainer","onPrimaryContainer","secondaryContainer","onSecondaryContainer","tertiary","tertiaryContainer","onTertiaryContainer","surface","surfaceContainerLow","surfaceContainer","surfaceContainerHigh","surfaceContainerHighest","onSurface","onSurfaceVariant","outlineVariant","outline"];
for (const dark of [false,true]) { const s=new SchemeTonalSpot(Hct.fromInt(argbFromHex("#386A20")),dark,0);
 console.log(dark?"DARK":"LIGHT", keys.map(k=>k+"="+hexFromArgb(M[k].getArgb(s))).join(" ")); }
