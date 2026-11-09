using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG.Cards
{
    class Settlement : FieldCard
    {
        public Settlement(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int maxUnits, int maxBuildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, maxUnits, maxBuildings)
        {
        }
    }
}
