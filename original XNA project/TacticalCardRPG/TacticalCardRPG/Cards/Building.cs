using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;

namespace TacticalCardRPG.Cards
{
    public class Building : Equipable
    {
        public Building(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int units, int buildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, units, buildings)
        {
        }
    }
}
