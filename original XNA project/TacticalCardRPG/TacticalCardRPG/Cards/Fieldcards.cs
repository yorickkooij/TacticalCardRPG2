using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;

namespace TacticalCardRPG.Cards
{
    class Environmental : FieldCard
    {
        public Environmental(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int maxunits, int maxbuildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, maxunits, maxbuildings)
        {
        }
    }
}
